import { type ApiSchemaBase, type RequestConfig, type ResponseOf, type MethodsOf, type BeforeRequestMiddleware, type AfterResponseMiddleware, type ErrorMiddleware, type ApiClientOptions } from "./types";
/**
 * Replaces route parameter placeholders (`:param`) with actual values.
 *
 * @example
 * buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" })
 * // => "/users/1/posts/10"
 */
export declare function buildUrl<T extends string>(path: T, params: Record<string, string>): string;
/**
 * Builds a URL query string from an object of key-value pairs.
 * Filters out `undefined` and `null` values.
 *
 * @example
 * buildQuery({ page: 1, limit: 10, search: "angular" })
 * // => "?page=1&limit=10&search=angular"
 */
export declare function buildQuery(query: Record<string, unknown>): string;
/**
 * A fully type-safe API client that uses the schema to enforce correct usage
 * at compile-time. Supports middleware (before, after, error) and runtime
 * validation of requests.
 *
 * @typeParam TSchema — The API schema describing all available endpoints.
 */
export declare class ApiClient<TSchema extends ApiSchemaBase> {
    private readonly baseUrl;
    private readonly defaultHeaders;
    private readonly middleware;
    constructor(options: ApiClientOptions);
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
    request<TPath extends keyof TSchema & string, TMethod extends MethodsOf<TSchema, TPath>>(path: TPath, method: TMethod, config: RequestConfig<TSchema, TPath, TMethod>): Promise<ResponseOf<TSchema, TPath, TMethod>>;
}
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
export declare function createApiClient<TSchema extends ApiSchemaBase>(options?: ApiClientOptions): ApiClient<TSchema>;
//# sourceMappingURL=api-client.d.ts.map