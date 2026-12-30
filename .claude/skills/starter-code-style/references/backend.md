# Backend: apps/api and packages/schema

Hono on Cloudflare Workers, Drizzle on Postgres (through Hyperdrive), zod v4, vitest. Reference module: `apps/api/src/api/notes`.

## Layout

```
packages/schema/<module>.ts            request/response schemas shared with web
apps/api/src/
  index.ts                             mounts every router under /api/v1
  api/<module>/
    index.ts                           routes only
    service.ts                         business rules, response mapping
    repository.ts                      Drizzle queries only
    schema.ts                          row types inferred from the tables
    __tests__/service.spec.ts          service unit tests
    __tests__/integration.spec.ts      route tests
  api/__tests__/tenant-isolation.spec.ts  fails when a repository query skips tenantId
  api/middleware/index.ts              all middleware, all lib instances
  db/schema/shared/pg/<module>.ts      table definitions
  lib/                                 clients and cross-cutting helpers
  types/index.ts                       Bindings, Variables, DatabaseContext
```

Each layer only calls the one below it. A route never touches `db` except to pass `c.var.db` to a service. A service never builds a Drizzle query. A repository never throws a domain error or shapes a response. A service may call another module's repository or service, but not another module's route.

## Shared schema (`packages/schema/<module>.ts`)

One file per module, re-exported from `packages/schema/index.ts` in alphabetical order.

- Naming: `saveNoteSchema` (or `createXSchema` / `updateXSchema` when they differ), `noteListQuerySchema`, `noteResponseSchema`, `notesResponseSchema` (list wrapper `{ notes: [...] }`), enums as a `const` array plus schema so the table definition can reuse the array.
- Response schemas for a table row are wrapped in `z.preprocess(mapUuidToId, z.object({ id: z.string(), ... }))` so the uuid is exposed as `id`.
- Build update schemas from create schemas: `createXSchema.omit({ ... }).partial()`.
- Validation messages are Indonesian, plain strings: `z.string().trim().min(1, "Judul catatan wajib diisi")`.
- Query schemas use `z.coerce` for numbers and `.optional().default(...)` for filters, with `"all"` as the no-filter value. The shared `listQuerySchema` in `common.ts` covers search/limit/offset.
- Export inferred entity types at the bottom: `export type Note = z.infer<typeof noteResponseSchema>;`
- Two-space indentation.

## Tables (`db/schema/shared/pg/<module>.ts`)

```ts
export const noteTable = pgTable(
  "notes",
  {
    ...primaryKeys(),
    tenantId: tenantId(),
    title: text("title").notNull(),
    content: text("content"),
    ...timestamps(),
  },
  (table) => ({
    tenantIdIdx: index("notes_tenant_id_idx").on(table.tenantId),
  }),
);
```

- Variable `<singular>Table`, SQL table name plural snake_case, columns snake_case in SQL and camelCase in TS.
- `primaryKeys()` (numeric `id` + text `uuid`), `timestamps()` (`created_at`, `updated_at`, `deleted_at` as `timestamptz`), `tz()`, and `money()` (`numeric(14,2)` read as a number) come from `./columns`. The first two are functions on purpose: a shared column object makes Drizzle name every table's uuid constraint after the first table. `tenantId()` comes from `./tenant`.
- Every business table has `tenantId` with an index on it, child rows included. Table design, query, and migration rules are in the `starter-database` skill.
- Enums are `text("col", { enum: [...] })` using the array exported from `@starter/schema`, not `pgEnum`.
- Everything is soft-deleted through `deletedAt`. Unique indexes on soft-deleted tables need `.where(sql\`... and ${table.deletedAt} is null\`)`.
- Export the new file from `db/schema/shared/pg/index.ts`.
- After changing a table, generate the migration and run it on the development database, as described under "Migrations" in the `starter-database` skill. Do not write SQL into `generated-pg` by hand.

## Module schema (`api/<module>/schema.ts`)

Row types inferred from the table, used for internal types:

```ts
export type NoteRow = typeof noteTable.$inferSelect;
```

## Repository

```ts
export const getNoteByUuidRepository = async (
  db: DatabaseContext,
  tenantId: number,
  uuid: string,
) => {
  return db.query.noteTable.findFirst({
    where: and(
      eq(noteTable.tenantId, tenantId),
      eq(noteTable.uuid, uuid),
      isNull(noteTable.deletedAt),
    ),
  });
};
```

- Exported arrow functions named `<verb><Entity>Repository`. First parameter is always `db: DatabaseContext`, so the same function works with a transaction handle.
- Every query on a tenant-owned table filters by `tenantId` (the numeric id) and `isNull(deletedAt)`. Tenants are isolated in the application, not by row-level security, so a query that omits the filter leaks data across tenants. `api/__tests__/tenant-isolation.spec.ts` fails when a repository function does not use `tenantId`; a deliberate exception (an auth lookup, a child row) goes in that file's allowlist with its reason.
- Reads use `db.query.<table>.findFirst/findMany`. Writes use `db.insert/update(...).returning()` and return the first row: `const [note] = await ...; return note;`
- Delete is an update that sets `deletedAt` to `new Date()`. `updatedAt` is maintained by the column itself.
- List filters are collected in a `conditions: (SQL | undefined)[]` array and passed to `and(...conditions)`. Search uses `ilike`.
- Write-payload types (`NoteWriteData`, `NoteUpdateData`) are declared at the top of the file.
- Return rows as they are. No response mapping and no thrown errors here.

## Service

```ts
export const getNoteService = async (
  db: DatabaseContext,
  tenantId: number,
  noteId: string,
) => {
  const note = await getNoteByUuidRepository(db, tenantId, noteId);

  if (!note) {
    throw new NotFoundError("Catatan tidak ditemukan");
  }

  return toNoteResponse(note);
};
```

- Exported arrow functions named `<verb><Entity>Service`. Signature is `(db, tenantId, ...ids, payload)`. Services take what they need as arguments; they do not receive the Hono context.
- Payload types are `z.infer<typeof saveNoteSchema>` from `@starter/schema`.
- Errors are the classes in `@/lib/error` (`BadRequestError` 400, `ValidationError` 400, `NotFoundError` 404, `ConflictError` 409, `UnauthorizedError` 401, `ForbiddenError` 403) with an Indonesian message. Never return an error object or a `{ success: false }` shape, and never build a response with a status code here. Anything else thrown becomes a 500 with a generic message.
- Every return value goes through the response schema in a module-private mapper: `const toNoteResponse = (record) => noteResponseSchema.parse({ id: record.uuid, ..., createdAt: record.createdAt.getTime() })`. This strips internal columns and the numeric id, and turns `Date` columns into the epoch milliseconds the API exposes.
- More than one write means a transaction, with `tx` passed to the repositories:

```ts
const note = await db.transaction(async (tx) => {
  const created = await createNoteRepository(tx, { uuid: uuidv4(), ... });
  // more writes with tx
  return created;
});
```

- Generate ids with `uuidv4()` from `uuid`. `createdAt` and `updatedAt` are filled by the database; take `const now = new Date()` once when a service needs the same instant in several writes.
- Module-private helpers (`normalize...`, `assert...`, `to...Response`) are un-exported `const` arrows above the services that use them.
- Log through the pino logger passed in when needed, not `console.log`.

## Routes (`index.ts`)

```ts
export const notesAPI = appFactory.createApp();

notesAPI.use("/*", authMiddleware, tenantMiddleware);

notesAPI.post(
  "/",
  describeRoute({
    tags: ["Notes"],
    description: "Tambah catatan",
    responses: {
      200: {
        description: "Catatan berhasil dibuat",
        content: {
          "application/json": {
            schema: resolver(successResponseSchema(noteResponseSchema)),
          },
        },
      },
    },
  }),
  validator("json", saveNoteSchema, validationHook),
  async (c) => {
    const tenant = requireTenant(c);
    const result = await createNoteService(
      c.var.db,
      tenant.id,
      c.req.valid("json"),
    );

    return successResponse(c, result);
  },
);
```

- Create the router with `appFactory.createApp()` and export it by name as `<module>API`. Mount it in `src/index.ts` with `apiV1.route("/<plural-kebab>", <module>API)`.
- Every route has `describeRoute` with a tag, an Indonesian description, and the 200 schema wrapped in `successResponseSchema(...)`.
- Body validation is `validator("json", schema, validationHook)` from `hono-openapi`, with `validationHook` from `@/lib/validator`.
- List query params are passed as `c.req.query()` and parsed in the service with the query schema.
- Tenant routes use `authMiddleware, tenantMiddleware`, then read the tenant with `requireTenant(c)` from `@/lib/context` (`requireUser(c)` and `requireParam(c, "id")` live there too). The tenant is resolved from the session, never from a header or parameter the client sends.
- Auth is built into the API: a random bearer token whose SHA-256 hash is stored in `sessions`, so logout can revoke it. Do not add an auth library.
- Handlers stay thin: read input, call one service, return `successResponse(c, result)`. Lists are returned under a named key: `successResponse(c, { notes: result })`.
- No `try/catch` in handlers. `app.onError` sends every thrown error through `errorResponse`.
- Declare static paths before `/:id`.

## Middleware and lib instances

Clients for external services are constructed in a middleware in `api/middleware/index.ts`, set with `c.set(...)`, and typed in `Variables` in `types/index.ts`. A new client follows the same three steps; do not instantiate one inside a service or handler. New env vars are added to `Bindings`. Middleware errors are internal, so their messages are English.

## Tests

Every service you add or change gets a spec in the module's `__tests__` folder, run before you report the work as done. How to write it (mocking the repository, route specs with `app.request`, the tenant-isolation guard) is in the `starter-testing` skill; read it before writing or changing a spec.
