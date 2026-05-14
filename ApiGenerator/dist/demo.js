"use strict";
// =============================================================================
// demo.ts — Demonstrates type-safe API client usage
// =============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
const api_client_1 = require("./api-client");
// =============================================================================
// 1. Utility Type Demonstrations
// =============================================================================
console.log("═══════════════════════════════════════════════════════════════");
console.log("  Type-Safe API Client Generator — Demo");
console.log("═══════════════════════════════════════════════════════════════");
console.log();
// Result: Record<string, never>
// Verify at runtime that the types work as expected
const exampleParams = { id: "42" };
const exampleNestedParams = { id: "1", postId: "10" };
const exampleNoParams = {};
console.log("ExtractRouteParams<\"/users/:id\">:", exampleParams);
console.log("ExtractRouteParams<\"/users/:id/posts/:postId\">:", exampleNestedParams);
console.log("ExtractRouteParams<\"/users\">:", exampleNoParams);
console.log();
// Result: "GET" | "PATCH" | "DELETE"
const userMethods = ["GET", "POST"];
const userIdMethods = ["GET", "PATCH", "DELETE"];
console.log("MethodsOf<ApiSchema, \"/users\">:", userMethods);
console.log("MethodsOf<ApiSchema, \"/users/:id\">:", userIdMethods);
console.log();
// Result: "/users/:id"
const getPaths = ["/users", "/users/:id"];
const postPaths = ["/users"];
const deletePaths = ["/users/:id"];
console.log("PathsWithMethod<ApiSchema, \"GET\">:", getPaths);
console.log("PathsWithMethod<ApiSchema, \"POST\">:", postPaths);
console.log("PathsWithMethod<ApiSchema, \"DELETE\">:", deletePaths);
console.log();
// Result: { success: boolean }
const mockUsersList = [
    { id: 1, name: "Alice", email: "alice@example.com" },
    { id: 2, name: "Bob", email: "bob@example.com" },
];
const mockSingleUser = {
    id: 1,
    name: "Alice",
    email: "alice@example.com",
};
const mockDeleteResponse = { success: true };
console.log("ResponseOf<ApiSchema, \"/users\", \"GET\">:", mockUsersList);
console.log("ResponseOf<ApiSchema, \"/users/:id\", \"GET\">:", mockSingleUser);
console.log("ResponseOf<ApiSchema, \"/users/:id\", \"DELETE\">:", mockDeleteResponse);
console.log();
// =============================================================================
// 2. URL Builder
// =============================================================================
console.log("─── URL Builder ───────────────────────────────────────────────");
const url1 = (0, api_client_1.buildUrl)("/users/:id", { id: "42" });
console.log("buildUrl(\"/users/:id\", { id: \"42\" }):", url1);
// => /users/42
const url2 = (0, api_client_1.buildUrl)("/users/:id/posts/:postId", {
    id: "1",
    postId: "10",
});
console.log("buildUrl(\"/users/:id/posts/:postId\", { id: \"1\", postId: \"10\" }):", url2);
// => /users/1/posts/10
console.log();
// =============================================================================
// 3. Query String Builder
// =============================================================================
console.log("─── Query String Builder ──────────────────────────────────────");
const qs1 = (0, api_client_1.buildQuery)({ page: 1, limit: 10, search: "angular" });
console.log("buildQuery({ page: 1, limit: 10, search: \"angular\" }):", qs1);
// => ?page=1&limit=10&search=angular
const qs2 = (0, api_client_1.buildQuery)({ page: 2 });
console.log("buildQuery({ page: 2 }):", qs2);
// => ?page=2
const qs3 = (0, api_client_1.buildQuery)({});
console.log("buildQuery({}):", qs3);
// => "" (empty)
console.log();
// =============================================================================
// 4. ApiClient — Type-safe request calls (compile-time demonstrations)
// =============================================================================
console.log("─── ApiClient — Type-safe Requests ────────────────────────────");
const client = (0, api_client_1.createApiClient)({
    baseUrl: "https://api.example.com",
});
// Register middleware
client.use("beforeRequest", (ctx) => {
    console.log(`  [middleware:before] ${ctx.method} ${ctx.url}`);
    return ctx;
});
client.use("afterResponse", (ctx) => {
    console.log(`  [middleware:after] Status: ${ctx.status}, Path: ${ctx.path}`);
    return ctx;
});
client.use("onError", (ctx) => {
    console.log(`  [middleware:error] ${ctx.error.message}`);
});
// The following calls demonstrate type-safety at the call site.
// They would require a running server, so we wrap them in async and catch errors.
async function demonstrateTypeSafeRequests() {
    console.log("\n  Demonstrating type-safe request signatures...\n");
    // --- GET /users with query ---
    // TypeScript infers: Promise<{ id: number; name: string; email: string }[]>
    try {
        const users = await client.request("/users", "GET", {
            query: { page: 1, limit: 10 },
        });
        console.log("  GET /users response:", users);
    }
    catch {
        console.log("  GET /users — request failed (expected: no server)");
    }
    // --- GET /users/:id with params ---
    // TypeScript infers: Promise<{ id: number; name: string; email: string }>
    try {
        const user = await client.request("/users/:id", "GET", {
            params: { id: "123" },
        });
        console.log("  GET /users/:id response:", user);
    }
    catch {
        console.log("  GET /users/:id — request failed (expected: no server)");
    }
    // --- POST /users with body ---
    // TypeScript infers: Promise<{ id: number; name: string; email: string }>
    try {
        const createdUser = await client.request("/users", "POST", {
            body: { name: "John", email: "john@example.com" },
        });
        console.log("  POST /users response:", createdUser);
    }
    catch {
        console.log("  POST /users — request failed (expected: no server)");
    }
    // --- PATCH /users/:id ---
    // TypeScript infers: Promise<{ id: number; name: string; email: string }>
    try {
        const updatedUser = await client.request("/users/:id", "PATCH", {
            params: { id: "123" },
            body: { name: "John Updated" },
        });
        console.log("  PATCH /users/:id response:", updatedUser);
    }
    catch {
        console.log("  PATCH /users/:id — request failed (expected: no server)");
    }
    // --- DELETE /users/:id ---
    // TypeScript infers: Promise<{ success: boolean }>
    try {
        const deleteResult = await client.request("/users/:id", "DELETE", {
            params: { id: "123" },
        });
        console.log("  DELETE /users/:id response:", deleteResult);
    }
    catch {
        console.log("  DELETE /users/:id — request failed (expected: no server)");
    }
    console.log();
}
demonstrateTypeSafeRequests()
    .then(() => {
    console.log("═══════════════════════════════════════════════════════════════");
    console.log("  Demo complete. All types verified at compile-time!");
    console.log("═══════════════════════════════════════════════════════════════");
})
    .catch((err) => {
    console.error("Unexpected demo error:", err);
});
//# sourceMappingURL=demo.js.map