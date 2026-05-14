"use strict";
// =============================================================================
// api-client.ts — Type-safe API client with middleware and runtime validation
// =============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiClient = void 0;
exports.buildUrl = buildUrl;
exports.buildQuery = buildQuery;
exports.createApiClient = createApiClient;
const types_1 = require("./types");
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
function buildUrl(path, params) {
    let url = path;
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
function buildQuery(query) {
    const entries = Object.entries(query).filter(([, value]) => value !== undefined && value !== null);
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
function validateRequest(path, method, config) {
    // Validate path
    if (typeof path !== "string" || path.length === 0) {
        throw new types_1.ValidationError("path", "Path must be a non-empty string");
    }
    // Validate method
    const validMethods = [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
    ];
    if (!validMethods.includes(method)) {
        throw new types_1.ValidationError("method", `Method must be one of: ${validMethods.join(", ")}. Got: "${method}"`);
    }
    // Extract expected params from the route pattern
    const paramMatches = path.match(/:([a-zA-Z_][a-zA-Z0-9_]*)/g);
    if (paramMatches && paramMatches.length > 0) {
        const expectedParams = paramMatches.map((p) => p.slice(1));
        const providedParams = config["params"];
        if (!providedParams ||
            typeof providedParams !== "object" ||
            providedParams === null) {
            throw new types_1.ValidationError("params", `Route "${path}" requires params: ${expectedParams.join(", ")}`);
        }
        const paramsRecord = providedParams;
        for (const param of expectedParams) {
            if (!(param in paramsRecord)) {
                throw new types_1.ValidationError(`params.${param}`, `Missing required route parameter "${param}" for path "${path}"`);
            }
            if (typeof paramsRecord[param] !== "string") {
                throw new types_1.ValidationError(`params.${param}`, `Route parameter "${param}" must be a string`);
            }
        }
    }
    // Validate body if provided
    if ("body" in config && config["body"] !== undefined) {
        if (typeof config["body"] !== "object" || config["body"] === null) {
            throw new types_1.ValidationError("body", "Body must be an object");
        }
    }
    // Validate query if provided
    if ("query" in config && config["query"] !== undefined) {
        if (typeof config["query"] !== "object" || config["query"] === null) {
            throw new types_1.ValidationError("query", "Query must be an object");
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
class ApiClient {
    constructor(options) {
        this.baseUrl = options.baseUrl.replace(/\/+$/, "");
        this.defaultHeaders = options.headers ?? {};
        this.middleware = {
            beforeRequest: [],
            afterResponse: [],
            onError: [],
        };
    }
    use(hook, fn) {
        switch (hook) {
            case "beforeRequest":
                this.middleware.beforeRequest.push(fn);
                break;
            case "afterResponse":
                this.middleware.afterResponse.push(fn);
                break;
            case "onError":
                this.middleware.onError.push(fn);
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
    async request(path, method, config) {
        // ---- Runtime validation ----
        validateRequest(path, method, config);
        // ---- Build URL ----
        const configRecord = config;
        const params = (configRecord["params"] ?? {});
        const query = configRecord["query"];
        const body = configRecord["body"];
        let url = this.baseUrl + buildUrl(path, params);
        if (query) {
            url += buildQuery(query);
        }
        // ---- Before-request middleware ----
        let context = {
            path,
            method: method,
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
            const fetchOptions = {
                method: method,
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
                throw new Error(`HTTP ${response.status}: ${response.statusText} — ${method} ${context.url}`);
            }
            const responseData = await response.json();
            // ---- After-response middleware ----
            const responseHeaders = {};
            response.headers.forEach((value, key) => {
                responseHeaders[key] = value;
            });
            let afterContext = {
                path,
                method: method,
                url: context.url,
                status: response.status,
                response: responseData,
                headers: responseHeaders,
            };
            for (const mw of this.middleware.afterResponse) {
                afterContext = await mw(afterContext);
            }
            return afterContext.response;
        }
        catch (error) {
            // ---- Error middleware ----
            const errorObj = error instanceof Error ? error : new Error(String(error));
            const errorContext = {
                path,
                method: method,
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
exports.ApiClient = ApiClient;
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
function createApiClient(options = { baseUrl: "" }) {
    return new ApiClient(options);
}
//# sourceMappingURL=api-client.js.map