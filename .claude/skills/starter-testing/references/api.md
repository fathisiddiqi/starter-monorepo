# API tests

Vitest in the `node` environment with globals on: `describe`, `it`, `expect`, `vi` are used without importing them. Imports use the `@/` alias for `src`.

## Contents

- Service specs
- Route specs
- Repositories and the tenant-isolation guard
- Schema spec
- Lib clients and parsers
- Time
- Type casts in specs

## Service specs

Reference: `api/notes/__tests__/service.spec.ts`.

Mock every repository module the service imports, and any other service it calls. The service under test is imported for real.

```ts
import type { DatabaseContext } from "@/types";
import * as repository from "../repository";
import { getNoteService } from "../service";

vi.mock("../repository");
vi.mock("uuid", () => ({ v4: () => "generated-uuid" }));

const TENANT_ID = 7;

describe("Note Service", () => {
  const mockDb = {
    transaction: vi.fn(async (callback) => callback(mockDb)),
  } as unknown as DatabaseContext;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getNoteService", () => {
    it("throws when the note does not exist", async () => {
      (repository.getNoteByUuidRepository as any).mockResolvedValue(undefined);

      await expect(
        getNoteService(mockDb, TENANT_ID, "missing"),
      ).rejects.toThrow("Catatan tidak ditemukan");
    });
  });
});
```

- `mockDb.transaction` runs its callback with `mockDb`, so code inside a transaction is exercised without a database.
- Set mock results with `(repository.fn as any).mockResolvedValue(...)`. Use `mockImplementation` when the result depends on the input (a create that echoes its data).
- One nested `describe` per service function. Defaults shared by its tests go in that `describe`'s `beforeEach`.
- Assert the mapped response (uuid exposed as `id`, timestamps as epoch milliseconds, money as number) and that the repository was called with `TENANT_ID`.
- Errors are asserted by the Indonesian message the user would see.
- For a multi-write service, assert the writes happened through the transaction and that a failure in a later step rejects.

## Route specs

Reference: `api/notes/__tests__/integration.spec.ts`.

Write one when the route does more than validate and call a service: signature verification, reading headers, file streaming. A route that only forwards to a service is covered by the service spec.

```ts
const request = (path: string, init?: RequestInit) => {
  const app = new Hono<any>();
  app.use("*", async (c, next) => {
    c.set("logger", { error: vi.fn() });
    c.set("db", {} as any);
    await next();
  });
  app.route("/api/v1/notes", notesAPI);
  app.onError((err, c) => errorResponse(c as any, err));

  return app.request(path, init, env, executionContext);
};
```

- A fresh `Hono` app per request, the router mounted on its real prefix, `errorResponse` as `onError` so thrown errors become real status codes.
- The third argument of `app.request` is `env` (bindings and secrets as plain fakes); the fourth is the execution context.
- Context variables a handler reads (`logger`, `db`, a lib client) are set in a small middleware. When the route uses middleware from `@/api/middleware`, mock that module (make `authMiddleware` set a fake user and `tenantMiddleware` set `{ id: 7, uuid: "tenant-uuid" }`) and mock `../service`.
- Assert the status, `body.data`, and the effect (which service was called with which arguments, or not called).
- When you add a webhook or any route that verifies a signature, always cover: no signature, wrong secret, signature for a different body, and an unset secret.

## Repositories and the tenant-isolation guard

Repositories have no unit specs because no spec opens a database. Their safety net is `api/__tests__/tenant-isolation.spec.ts`, which reads every `repository.ts` and fails when an exported function on tenant-owned data neither takes the tenant into account nor is listed as an exception.

When it fails on your new function:

1. Add the `tenantId` filter. This is the answer almost every time.
2. Only if the function cannot be tenant-scoped by design (an auth lookup by email, a session lookup by token hash), add it to the allowlist with the reason as the value. The reason must say why it is safe, not just what it does.

Never add an entry to make the guard pass without that reasoning. The guard also fails on a stale entry, so rename or remove the entry when you rename or remove the function, and add a new module with a `repository.ts` to the module list in its first test.

## Schema spec

`db/__tests__/schema.spec.ts` asserts the number of tables and that constraint and index names are unique and follow the naming rule. Adding a table means updating the count there. A table change also needs a migration; see the `starter-database` skill.

## Lib clients and parsers

Parsers are pure: feed a payload, assert the parsed value with `toEqual`. Build payloads with a helper that takes overrides, and cover every shape the provider documents plus `ignored` for unknown and incomplete payloads.

HTTP clients stub `fetch`:

```ts
const fetchMock = vi.fn();
const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify({ data }), { status });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});
```

- Assert the exact URL, method, auth header, and parsed body sent, and the value returned.
- Use `mockResolvedValueOnce` in order for a call that makes several requests.
- Cover the error mapping and that other failures pass through.
- These specs prove the client matches the documentation, not that the provider behaves as documented. Say so when a client has never been run against the real service.

## Time

Pass a fixed date where the function accepts one. Otherwise:

```ts
vi.useFakeTimers();
vi.setSystemTime(new Date("2026-11-13T03:00:00Z"));
// ...
vi.useRealTimers();
```

Always restore real timers, in `afterEach` when more than one test fakes them.

## Type casts in specs

`as any` and `as unknown as T` are accepted for mocks and fakes (the lint rule is off in the API, and specs are not type-checked). They are for the test doubles only; the values under assertion should have their real shape so a wrong field name fails the test.
