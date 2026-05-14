# 🔒 Type-Safe API Client Generator

Типобезпечний генератор API-клієнта на TypeScript, який використовує систему типів для валідації запитів **на етапі компіляції** — ще до запуску коду.

## Ідея

Описується схема API (endpoint'и, методи, параметри, тіло запиту, відповідь), і TypeScript **автоматично виводить**:

- які endpoint'и існують
- який HTTP method дозволений для кожного шляху
- які `params`, `query`, `body` потрібні
- який тип відповіді повертається
- які поля обов'язкові, а які — ні

Неправильні виклики ловляться компілятором:

```typescript
const client = createApiClient<ApiSchema>({
  baseUrl: "https://api.example.com"
});

// ✅ TypeScript знає: response — це { id: number; name: string; email: string }[]
const users = await client.request("/users", "GET", {
  query: { page: 1, limit: 10 }
});

// ✅ params обов'язкові для параметризованих маршрутів
const user = await client.request("/users/:id", "GET", {
  params: { id: "123" }
});

// ❌ Не компілюється — DELETE не існує для /users
client.request("/users", "DELETE", {});

// ❌ Не компілюється — body обов'язковий для POST
client.request("/users", "POST", {});

// ❌ Не компілюється — невідомий шлях
client.request("/unknown", "GET", {});
```

## Структура проєкту

```
src/
  types.ts          — Система типів (ExtractRouteParams, RequestConfig, ResponseOf тощо)
  api-schema.ts     — Визначення API-схеми
  api-client.ts     — Клас ApiClient, buildUrl, buildQuery, middleware
  demo.ts           — Демонстрація роботи
  type-tests.ts     — Тести типів через @ts-expect-error
```

## Utility-типи

| Тип | Опис |
|-----|------|
| `ExtractRouteParams<T>` | Витягує параметри з URL-шаблону (`"/users/:id"` → `{ id: string }`) |
| `MethodsOf<Schema, Path>` | Повертає дозволені HTTP-методи для шляху |
| `PathsWithMethod<Schema, Method>` | Повертає шляхи, що підтримують конкретний метод |
| `ResponseOf<Schema, Path, Method>` | Тип відповіді для path + method |
| `RequestConfig<Schema, Path, Method>` | Автоматично збирає config (params / query / body) |

## Додаткові можливості

- **URL Builder** — підстановка параметрів у маршрут: `/users/:id` → `/users/42`
- **Query Builder** — побудова query string з об'єкта
- **Middleware** — хуки `beforeRequest`, `afterResponse`, `onError` (типізовані)
- **Runtime validation** — перевірка config перед виконанням запиту

## TypeScript фічі

Generics, generic constraints, `keyof`, indexed access types, mapped types, conditional types, `infer`, template literal types, utility types. Жодного `any` — strict mode.

## Запуск

```bash
npm install
npm run build
npm run demo
```
