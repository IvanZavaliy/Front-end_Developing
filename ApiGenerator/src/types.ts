// =============================================================================
// types.ts — Core type system for the type-safe API client generator
// =============================================================================

// -----------------------------------------------------------------------------
// HTTP Methods
// -----------------------------------------------------------------------------

/** All supported HTTP methods */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// -----------------------------------------------------------------------------
// Endpoint Definition Shape
// -----------------------------------------------------------------------------

/**
 * Describes a single endpoint configuration within the schema.
 * Each endpoint may optionally include params, query, body, and must have response.
 */
export interface EndpointDefinition {
  params?: Record<string, string>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  response: unknown;
}

/**
 * A route entry maps HTTP methods to their endpoint definitions.
 */
export type RouteDefinition = {
  [M in HttpMethod]?: EndpointDefinition;
};

/**
 * The top-level API schema maps route paths to their route definitions.
 */
export type ApiSchemaBase = {
  [path: string]: RouteDefinition;
};

// -----------------------------------------------------------------------------
// ExtractRouteParams — Extracts dynamic :param segments from a route string
// Uses template literal types + recursive inference
// -----------------------------------------------------------------------------

/**
 * Recursively extracts route parameters from a URL pattern string.
 *
 * @example
 * type Params = ExtractRouteParams<"/users/:id/posts/:postId">
 * // Result: { id: string; postId: string }
 *
 * type NoParams = ExtractRouteParams<"/users">
 * // Result: {}  (empty object — no route params)
 */
export type ExtractRouteParams<T extends string> =
  T extends `${string}:${infer Param}/${infer Rest}`
    ? { [K in Param | keyof ExtractRouteParams<Rest>]: string }
    : T extends `${string}:${infer Param}`
      ? { [K in Param]: string }
      : {};

// -----------------------------------------------------------------------------
// MethodsOf — Returns the union of HTTP methods available for a given path
// -----------------------------------------------------------------------------

/**
 * Extracts the allowed HTTP methods for a specific path in the schema.
 *
 * @example
 * type UserMethods = MethodsOf<ApiSchema, "/users">
 * // Result: "GET" | "POST"
 */
export type MethodsOf<
  TSchema extends ApiSchemaBase,
  TPath extends keyof TSchema
> = Extract<keyof TSchema[TPath], HttpMethod>;

// -----------------------------------------------------------------------------
// PathsWithMethod — Returns only paths that support a specific HTTP method
// -----------------------------------------------------------------------------

/**
 * Filters paths that have a specific method defined.
 *
 * @example
 * type PostPaths = PathsWithMethod<ApiSchema, "POST">
 * // Result: "/users"
 */
export type PathsWithMethod<
  TSchema extends ApiSchemaBase,
  TMethod extends HttpMethod
> = {
  [P in keyof TSchema & string]: TMethod extends keyof TSchema[P] ? P : never;
}[keyof TSchema & string];

// -----------------------------------------------------------------------------
// ResponseOf — Extracts the response type for a specific path + method
// -----------------------------------------------------------------------------

/**
 * Returns the response type for a given path and method combination.
 *
 * @example
 * type UserResponse = ResponseOf<ApiSchema, "/users/:id", "GET">
 * // Result: { id: number; name: string; email: string }
 */
export type ResponseOf<
  TSchema extends ApiSchemaBase,
  TPath extends keyof TSchema & string,
  TMethod extends keyof TSchema[TPath] & HttpMethod
> = TSchema[TPath][TMethod] extends EndpointDefinition
  ? TSchema[TPath][TMethod]["response"]
  : never;

// -----------------------------------------------------------------------------
// RequestConfig — Builds the config shape based on endpoint definition
// Conditionally includes params, query, body depending on the schema
// -----------------------------------------------------------------------------

/**
 * Helper: checks if an object type has real, concrete keys (not just `string`).
 * `{}` → false, `{ id: string }` → true.
 * Uses `[keyof T] extends [never]` pattern to correctly handle empty objects
 * vs `Record<string, never>`.
 */
type IsEmptyObject<T> = [keyof T] extends [never] ? true : false;

/**
 * Builds the request configuration type for a given endpoint.
 *
 * Rules:
 * - If the endpoint has `params`, they are required in config
 * - If the route contains `:param` segments, params inferred from path are required
 * - If the endpoint has `query`, it is allowed (and optional fields stay optional)
 * - If the endpoint has `body`, it is required in config
 * - If the endpoint has none of the above, config can be an empty object
 * - Fields NOT defined in the schema are forbidden (no extra keys)
 */
export type RequestConfig<
  TSchema extends ApiSchemaBase,
  TPath extends keyof TSchema & string,
  TMethod extends keyof TSchema[TPath] & HttpMethod
> = TSchema[TPath][TMethod] extends EndpointDefinition
  ? // --- Params ---
    (TSchema[TPath][TMethod] extends { params: infer P }
      ? { params: P }
      : IsEmptyObject<ExtractRouteParams<TPath>> extends true
        ? {}
        : { params: ExtractRouteParams<TPath> })
    // --- Query ---
    & (TSchema[TPath][TMethod] extends { query: infer Q }
        ? { query?: Q }
        : { query?: never })
    // --- Body ---
    & (TSchema[TPath][TMethod] extends { body: infer B }
        ? { body: B }
        : { body?: never })
  : never;

// -----------------------------------------------------------------------------
// Middleware Types
// -----------------------------------------------------------------------------

/** Context passed to the before-request middleware */
export interface BeforeRequestContext {
  path: string;
  method: HttpMethod;
  url: string;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  headers: Record<string, string>;
}

/** Context passed to the after-response middleware */
export interface AfterResponseContext<TResponse = unknown> {
  path: string;
  method: HttpMethod;
  url: string;
  status: number;
  response: TResponse;
  headers: Record<string, string>;
}

/** Context passed to the error middleware */
export interface ErrorContext {
  path: string;
  method: HttpMethod;
  url: string;
  error: Error;
}

/** Before-request middleware function signature */
export type BeforeRequestMiddleware = (
  context: BeforeRequestContext
) => BeforeRequestContext | Promise<BeforeRequestContext>;

/** After-response middleware function signature */
export type AfterResponseMiddleware = (
  context: AfterResponseContext
) => AfterResponseContext | Promise<AfterResponseContext>;

/** Error middleware function signature */
export type ErrorMiddleware = (
  context: ErrorContext
) => void | Promise<void>;

/** Aggregated middleware configuration */
export interface MiddlewareConfig {
  beforeRequest: BeforeRequestMiddleware[];
  afterResponse: AfterResponseMiddleware[];
  onError: ErrorMiddleware[];
}

// -----------------------------------------------------------------------------
// ApiClient Options
// -----------------------------------------------------------------------------

/** Configuration options for the ApiClient */
export interface ApiClientOptions {
  baseUrl: string;
  headers?: Record<string, string>;
}

// -----------------------------------------------------------------------------
// Validation Error
// -----------------------------------------------------------------------------

/** Custom error class for runtime validation failures */
export class ValidationError extends Error {
  public readonly field: string;
  public readonly reason: string;

  constructor(field: string, reason: string) {
    super(`Validation error for "${field}": ${reason}`);
    this.name = "ValidationError";
    this.field = field;
    this.reason = reason;
  }
}
