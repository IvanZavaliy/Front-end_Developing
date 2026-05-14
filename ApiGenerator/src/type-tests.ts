// =============================================================================
// type-tests.ts — Compile-time type safety tests using @ts-expect-error
// =============================================================================
//
// This file MUST compile without errors. Every @ts-expect-error comment is
// intentional and marks a line that TypeScript correctly rejects.
// If any @ts-expect-error becomes unnecessary (i.e., the line below it
// suddenly compiles), it means a type constraint was broken.
//
// Run: npx tsc --noEmit
// =============================================================================

import { createApiClient } from "./api-client";
import type { ApiSchema } from "./api-schema";
import type {
  ExtractRouteParams,
  MethodsOf,
  PathsWithMethod,
  ResponseOf,
  RequestConfig,
} from "./types";

// =============================================================================
// Create a typed client for tests
// =============================================================================

const client = createApiClient<ApiSchema>({
  baseUrl: "https://api.example.com",
});

// =============================================================================
// 1. Path must be strictly typed
// =============================================================================

// ✅ Valid paths
client.request("/users", "GET", {});
client.request("/users/:id", "GET", { params: { id: "1" } });

// ❌ Unknown path must NOT compile
// @ts-expect-error — "/unknown" is not a valid path in the schema
client.request("/unknown", "GET", {});

// @ts-expect-error — "/posts" is not a valid path in the schema
client.request("/posts", "GET", {});

// =============================================================================
// 2. Method must depend on path
// =============================================================================

// ✅ Valid methods for /users
client.request("/users", "GET", {});
client.request("/users", "POST", {
  body: { name: "Ann", email: "ann@mail.com" },
});

// ❌ DELETE does not exist for /users
// @ts-expect-error — DELETE is not allowed for "/users"
client.request("/users", "DELETE", {});

// @ts-expect-error — PUT is not allowed for "/users"
client.request("/users", "PUT", {});

// @ts-expect-error — PATCH is not allowed for "/users"
client.request("/users", "PATCH", { body: { name: "test" } });

// ✅ Valid methods for /users/:id
client.request("/users/:id", "GET", { params: { id: "1" } });
client.request("/users/:id", "PATCH", {
  params: { id: "1" },
  body: { name: "Updated" },
});
client.request("/users/:id", "DELETE", { params: { id: "1" } });

// @ts-expect-error — POST is not allowed for "/users/:id"
client.request("/users/:id", "POST", {
  params: { id: "1" },
  body: { name: "John", email: "john@example.com" },
});

// =============================================================================
// 3. Config must depend on the endpoint (params required when defined)
// =============================================================================

// ✅ Params provided correctly
client.request("/users/:id", "GET", {
  params: { id: "123" },
});

// ❌ Missing params for a parameterized route
// @ts-expect-error — params.id is required for "/users/:id" GET
client.request("/users/:id", "GET", {});

// @ts-expect-error — params.id is required for "/users/:id" DELETE
client.request("/users/:id", "DELETE", {});

// =============================================================================
// 4. Body must be required only where defined
// =============================================================================

// ✅ Body provided for POST
client.request("/users", "POST", {
  body: {
    name: "John",
    email: "john@example.com",
  },
});

// ❌ Missing body for POST
// @ts-expect-error — body is required for POST /users
client.request("/users", "POST", {});

// ❌ Body not allowed for GET /users
client.request("/users", "GET", {
  // @ts-expect-error — body should not be allowed for GET /users
  body: {
    name: "John",
  },
});

// ❌ Body not allowed for GET /users/:id
client.request("/users/:id", "GET", {
  params: { id: "1" },
  // @ts-expect-error — body should not be allowed for GET /users/:id
  body: { name: "John" },
});

// =============================================================================
// 5. Query must be allowed only where defined
// =============================================================================

// ✅ Query provided for GET /users
client.request("/users", "GET", {
  query: {
    page: 1,
  },
});

// ✅ Query with all optional fields
client.request("/users", "GET", {
  query: {
    page: 1,
    limit: 10,
  },
});

// ❌ Query not allowed for GET /users/:id
client.request("/users/:id", "GET", {
  params: { id: "1" },
  // @ts-expect-error — query is not defined for GET /users/:id
  query: { page: 1 },
});

// ❌ Query not allowed for DELETE /users/:id
client.request("/users/:id", "DELETE", {
  params: { id: "1" },
  // @ts-expect-error — query is not defined for DELETE /users/:id
  query: { page: 1 },
});

// =============================================================================
// 6. Response type must be automatically inferred
// =============================================================================

async function testResponseTypes(): Promise<void> {
  // TypeScript infers: { id: number; name: string; email: string }[]
  const users = await client.request("/users", "GET", {
    query: { page: 1 },
  });
  // Verify the type has the expected shape
  const _firstUserId: number = users[0]!.id;
  const _firstName: string = users[0]!.name;
  const _firstEmail: string = users[0]!.email;

  // TypeScript infers: { id: number; name: string; email: string }
  const user = await client.request("/users/:id", "GET", {
    params: { id: "123" },
  });
  const _userId: number = user.id;
  const _userName: string = user.name;

  // TypeScript infers: { success: boolean }
  const deleteResult = await client.request("/users/:id", "DELETE", {
    params: { id: "123" },
  });
  const _success: boolean = deleteResult.success;

  // TypeScript infers: { id: number; name: string; email: string }
  const created = await client.request("/users", "POST", {
    body: { name: "John", email: "john@example.com" },
  });
  const _createdId: number = created.id;

  // Suppress unused variable warnings
  void _firstUserId;
  void _firstName;
  void _firstEmail;
  void _userId;
  void _userName;
  void _success;
  void _createdId;
}

// =============================================================================
// 7. Additional: Params must match route definition
// =============================================================================

// ❌ Wrong param name
client.request("/users/:id", "GET", {
  // @ts-expect-error — "userId" does not match the expected "id" param
  params: { userId: "123" },
});

// =============================================================================
// 8. ExtractRouteParams type tests
// =============================================================================

// Simple route with one param
type _SingleParam = ExtractRouteParams<"/users/:id">;
const _sp: _SingleParam = { id: "42" };

// Route with two params
type _DoubleParam = ExtractRouteParams<"/users/:id/posts/:postId">;
const _dp: _DoubleParam = { id: "1", postId: "10" };

// Route without params — ExtractRouteParams<"/users"> is {}
type _NoParam = ExtractRouteParams<"/users">;
const _np: _NoParam = {};

// Verify _NoParam does NOT have an "id" key
// @ts-expect-error — {} has no property "id"
const _badNoParamAccess: string = _np.id;

void _sp;
void _dp;
void _np;
void _badNoParamAccess;

// =============================================================================
// 9. RequestConfig type tests
// =============================================================================

// GET /users → config can have optional query, no body, no params
type _GetUsersConfig = RequestConfig<ApiSchema, "/users", "GET">;
const _guc1: _GetUsersConfig = {};
const _guc2: _GetUsersConfig = { query: { page: 1 } };
const _guc3: _GetUsersConfig = { query: { page: 1, limit: 10 } };

// POST /users → config must have body
type _PostUsersConfig = RequestConfig<ApiSchema, "/users", "POST">;
const _puc: _PostUsersConfig = {
  body: { name: "John", email: "john@example.com" },
};

// GET /users/:id → config must have params
type _GetUserByIdConfig = RequestConfig<ApiSchema, "/users/:id", "GET">;
const _guic: _GetUserByIdConfig = { params: { id: "123" } };

void _guc1;
void _guc2;
void _guc3;
void _puc;
void _guic;

// =============================================================================
// 10. ResponseOf type tests
// =============================================================================

type _UsersResponse = ResponseOf<ApiSchema, "/users", "GET">;
const _ur: _UsersResponse = [
  { id: 1, name: "Alice", email: "alice@example.com" },
];

type _UserResponse = ResponseOf<ApiSchema, "/users/:id", "GET">;
const _user: _UserResponse = {
  id: 1,
  name: "Alice",
  email: "alice@example.com",
};

type _DeleteResponseType = ResponseOf<ApiSchema, "/users/:id", "DELETE">;
const _dr: _DeleteResponseType = { success: true };

void _ur;
void _user;
void _dr;

// =============================================================================
// 11. MethodsOf type tests
// =============================================================================

type _UsersMethods = MethodsOf<ApiSchema, "/users">;
const _um1: _UsersMethods = "GET";
const _um2: _UsersMethods = "POST";

// @ts-expect-error — DELETE is not a valid method for "/users"
const _um3: _UsersMethods = "DELETE";

type _UserIdMethods = MethodsOf<ApiSchema, "/users/:id">;
const _uim1: _UserIdMethods = "GET";
const _uim2: _UserIdMethods = "PATCH";
const _uim3: _UserIdMethods = "DELETE";

// @ts-expect-error — POST is not a valid method for "/users/:id"
const _uim4: _UserIdMethods = "POST";

void _um1;
void _um2;
void _um3;
void _uim1;
void _uim2;
void _uim3;
void _uim4;

// =============================================================================
// 12. PathsWithMethod type tests
// =============================================================================

type _GetRoutes = PathsWithMethod<ApiSchema, "GET">;
const _gr1: _GetRoutes = "/users";
const _gr2: _GetRoutes = "/users/:id";

type _PostRoutes = PathsWithMethod<ApiSchema, "POST">;
const _pr1: _PostRoutes = "/users";

// @ts-expect-error — "/users/:id" does not support POST
const _pr2: _PostRoutes = "/users/:id";

type _DeleteRoutes = PathsWithMethod<ApiSchema, "DELETE">;
const _dlr1: _DeleteRoutes = "/users/:id";

// @ts-expect-error — "/users" does not support DELETE
const _dlr2: _DeleteRoutes = "/users";

void _gr1;
void _gr2;
void _pr1;
void _pr2;
void _dlr1;
void _dlr2;

// =============================================================================
// Ensure this file compiles (but never runs — it's only for type-checking)
// =============================================================================

void testResponseTypes;

export {};
