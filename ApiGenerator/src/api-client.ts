// =============================================================================
// api-client.ts — Type-safe API client with middleware and runtime validation
// =============================================================================

import {
  type ApiSchemaBase,
  type HttpMethod,
  type RequestConfig,
  type ResponseOf,
  type MethodsOf,
  type BeforeRequestContext,
  type AfterResponseContext,
  type ErrorContext,
  type BeforeRequestMiddleware,
  type AfterResponseMiddleware,
  type ErrorMiddleware,
  type MiddlewareConfig,
  type ApiClientOptions,
  ValidationError,
} from "./types";

// =============================================================================
// URL Builder
// =============================================================================

/**
 * Replaces route parameter placeholders (`:param`) with actual values.
 *
 * @example
 * buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" })
 * // => "/users/1/posts/10"
 */
export function buildUrl<T extends string>(
  path: T,
  params: Record<string, string>
): string {
  let url: string = path;

  for (const [key, value] of Object.entries(params)) {
    url = url.replace(`:${key}`, encodeURIComponent(value));
  }

  return url;
}

// =============================================================================
// Query String Builder
// =============================================================================

/**
 * Builds a URL query string from an object of key-value pairs.
 * Filters out `undefined` and `null` values.
 *
 * @example
 * buildQuery({ page: 1, limit: 10, search: "angular" })
 * // => "?page=1&limit=10&search=angular"
 */
export function buildQuery(
  query: Record<string, unknown>
): string {
  const entries = Object.entries(query).filter(
    ([, value]) => value !== undefined && value !== null
  );

  if (entries.length === 0) {
    return "";
  }

  const queryString = entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join("&");

  return `?${queryString}`;
}

// =============================================================================
// Runtime Validation
// =============================================================================

/**
 * Validates the request config before sending.
 * Checks:
 *   - path is a non-empty string
 *   - method is a valid HTTP method
 *   - params exist when the route contains `:param` segments
 *   - body is an object (if provided)
 *   - query is an object (if provided)
 */
function validateRequest(
  path: string,
  method: string,
  config: Record<string, unknown>
): void {
  // Validate path
  if (typeof path !== "string" || path.length === 0) {
    throw new ValidationError("path", "Path must be a non-empty string");
  }

  // Validate method
  const validMethods: ReadonlyArray<string> = [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
  ];
  if (!validMethods.includes(method)) {
    throw new ValidationError(
      "method",
      `Method must be one of: ${validMethods.join(", ")}. Got: "${method}"`
    );
  }

  // Extract expected params from the route pattern
  const paramMatches = path.match(/:([a-zA-Z_][a-zA-Z0-9_]*)/g);
  if (paramMatches && paramMatches.length > 0) {
    const expectedParams = paramMatches.map((p) => p.slice(1));
    const providedParams = config["params"];

    if (
      !providedParams ||
      typeof providedParams !== "object" ||
      providedParams === null
    ) {
      throw new ValidationError(
        "params",
        `Route "${path}" requires params: ${expectedParams.join(", ")}`
      );
    }

    const paramsRecord = providedParams as Record<string, unknown>;
    for (const param of expectedParams) {
      if (!(param in paramsRecord)) {
        throw new ValidationError(
          `params.${param}`,
          `Missing required route parameter "${param}" for path "${path}"`
        );
      }
      if (typeof paramsRecord[param] !== "string") {
        throw new ValidationError(
          `params.${param}`,
          `Route parameter "${param}" must be a string`
        );
      }
    }
  }

  // Validate body if provided
  if ("body" in config && config["body"] !== undefined) {
    if (typeof config["body"] !== "object" || config["body"] === null) {
      throw new ValidationError("body", "Body must be an object");
    }
  }

  // Validate query if provided
  if ("query" in config && config["query"] !== undefined) {
    if (typeof config["query"] !== "object" || config["query"] === null) {
      throw new ValidationError("query", "Query must be an object");
    }
  }
}

// =============================================================================
// ApiClient Class
// =============================================================================

/**
 * A fully type-safe API client that uses the schema to enforce correct usage
 * at compile-time. Supports middleware (before, after, error) and runtime
 * validation of requests.
 *
 * @typeParam TSchema — The API schema describing all available endpoints.
 */
export class ApiClient<TSchema extends ApiSchemaBase> {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly middleware: MiddlewareConfig;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.defaultHeaders = options.headers ?? {};
    this.middleware = {
      beforeRequest: [],
      afterResponse: [],
      onError: [],
    };
  }

  // ---------------------------------------------------------------------------
  // Middleware registration
  // ---------------------------------------------------------------------------

  /**
   * Registers a before-request middleware.
   * Middleware are executed in registration order.
   */
  use(hook: "beforeRequest", fn: BeforeRequestMiddleware): this;
  /**
   * Registers an after-response middleware.
   * Middleware are executed in registration order.
   */
  use(hook: "afterResponse", fn: AfterResponseMiddleware): this;
  /**
   * Registers an error middleware.
   * Middleware are executed in registration order.
   */
  use(hook: "onError", fn: ErrorMiddleware): this;
  use(
    hook: "beforeRequest" | "afterResponse" | "onError",
    fn: BeforeRequestMiddleware | AfterResponseMiddleware | ErrorMiddleware
  ): this {
    switch (hook) {
      case "beforeRequest":
        this.middleware.beforeRequest.push(fn as BeforeRequestMiddleware);
        break;
      case "afterResponse":
        this.middleware.afterResponse.push(fn as AfterResponseMiddleware);
        break;
      case "onError":
        this.middleware.onError.push(fn as ErrorMiddleware);
        break;
    }
    return this;
  }

  // ---------------------------------------------------------------------------
  // request() — The core typed method
  // ---------------------------------------------------------------------------

  /**
   * Sends a type-safe HTTP request.
   *
   * @typeParam TPath   — The route path (must exist in the schema)
   * @typeParam TMethod — The HTTP method (must be valid for the path)
   *
   * @param path   — The route path string
   * @param method — The HTTP method
   * @param config — The request config (params, query, body) as determined by the schema
   *
   * @returns A promise resolving to the schema-defined response type
   */
  async request<
    TPath extends keyof TSchema & string,
    TMethod extends MethodsOf<TSchema, TPath>
  >(
    path: TPath,
    method: TMethod,
    config: RequestConfig<TSchema, TPath, TMethod>
  ): Promise<ResponseOf<TSchema, TPath, TMethod>> {
    // ---- Runtime validation ----
    validateRequest(path, method as string, config as Record<string, unknown>);

    // ---- Build URL ----
    const configRecord = config as Record<string, unknown>;
    const params = (configRecord["params"] ?? {}) as Record<string, string>;
    const query = configRecord["query"] as Record<string, unknown> | undefined;
    const body = configRecord["body"] as Record<string, unknown> | undefined;

    let url = this.baseUrl + buildUrl(path, params);
    if (query) {
      url += buildQuery(query);
    }

    // ---- Before-request middleware ----
    let context: BeforeRequestContext = {
      path,
      method: method as HttpMethod,
      url,
      query,
      body,
      headers: { ...this.defaultHeaders },
    };

    for (const mw of this.middleware.beforeRequest) {
      context = await mw(context);
    }

    // ---- Execute request ----
    try {
      const fetchOptions: RequestInit = {
        method: method as string,
        headers: {
          "Content-Type": "application/json",
          ...context.headers,
        },
      };

      if (context.body && method !== "GET") {
        fetchOptions.body = JSON.stringify(context.body);
      }

      const response = await fetch(context.url, fetchOptions);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${response.statusText} — ${method as string} ${context.url}`
        );
      }

      const responseData: unknown = await response.json();

      // ---- After-response middleware ----
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      let afterContext: AfterResponseContext = {
        path,
        method: method as HttpMethod,
        url: context.url,
        status: response.status,
        response: responseData,
        headers: responseHeaders,
      };

      for (const mw of this.middleware.afterResponse) {
        afterContext = await mw(afterContext);
      }

      return afterContext.response as ResponseOf<TSchema, TPath, TMethod>;
    } catch (error) {
      // ---- Error middleware ----
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      const errorContext: ErrorContext = {
        path,
        method: method as HttpMethod,
        url: context.url,
        error: errorObj,
      };

      for (const mw of this.middleware.onError) {
        await mw(errorContext);
      }

      throw errorObj;
    }
  }
}

// =============================================================================
// Factory function
// =============================================================================

/**
 * Creates a new type-safe ApiClient instance.
 *
 * @example
 * const client = createApiClient<ApiSchema>({
 *   baseUrl: "https://api.example.com"
 * });
 *
 * const users = await client.request("/users", "GET", {
 *   query: { page: 1, limit: 10 }
 * });
 */
export function createApiClient<TSchema extends ApiSchemaBase>(
  options: ApiClientOptions = { baseUrl: "" }
): ApiClient<TSchema> {
  return new ApiClient<TSchema>(options);
}
