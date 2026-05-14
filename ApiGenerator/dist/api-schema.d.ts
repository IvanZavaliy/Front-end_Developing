/**
 * ApiSchema describes the entire API surface.
 * TypeScript uses this type at compile-time to enforce:
 *   - valid paths
 *   - valid methods per path
 *   - correct params / query / body per endpoint
 *   - inferred response types
 */
export type ApiSchema = {
    "/users": {
        GET: {
            query: {
                page?: number;
                limit?: number;
            };
            response: {
                id: number;
                name: string;
                email: string;
            }[];
        };
        POST: {
            body: {
                name: string;
                email: string;
            };
            response: {
                id: number;
                name: string;
                email: string;
            };
        };
    };
    "/users/:id": {
        GET: {
            params: {
                id: string;
            };
            response: {
                id: number;
                name: string;
                email: string;
            };
        };
        PATCH: {
            params: {
                id: string;
            };
            body: {
                name?: string;
                email?: string;
            };
            response: {
                id: number;
                name: string;
                email: string;
            };
        };
        DELETE: {
            params: {
                id: string;
            };
            response: {
                success: boolean;
            };
        };
    };
};
//# sourceMappingURL=api-schema.d.ts.map