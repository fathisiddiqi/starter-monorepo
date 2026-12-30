---
name: starter-testing
description: How automated tests are written and run in this monorepo (vitest specs for the Hono API, the Next.js web apps, and the Expo mobile app). Use before writing, changing, fixing, or reviewing any `*.spec.ts` / `*.spec.tsx`, when adding or changing code that needs a spec (services, routes, lib clients, feature data, views, pages, mobile services), when a test fails or is flaky, and when deciding what a change has to cover — so new specs match the mocking and assertion patterns already in the repo.
---

# starter testing

Every layer already has a spec that shows how it is tested. Copy the nearest one instead of inventing a setup. This skill says which spec to copy, what a change has to cover, and how to run the result. Code conventions for the code under test are in the `starter-code-style` and `starter-mobile-code-style` skills.

Read the reference for the side you are testing:

- API (services, routes, guards, lib clients): [references/api.md](references/api.md)
- web and web-admin (feature data, views, pages): [references/web.md](references/web.md)
- mobile: the "Tests" section of `starter-mobile-code-style`, plus the mobile rows below

## What needs a spec

A change is not finished until the behavior it adds or changes is asserted by a spec that you ran.

| You changed | Spec that has to cover it |
| --- | --- |
| API service function | `api/<module>/__tests__/service.spec.ts` |
| API route with logic of its own (headers, streaming, signatures) | `api/<module>/__tests__/integration.spec.ts` |
| Repository function | No unit spec. `api/__tests__/tenant-isolation.spec.ts` checks it; see the API reference |
| Table or index | `db/__tests__/schema.spec.ts` (table count, constraint names) |
| Client or parser in `lib/` | `lib/<area>/__tests__/<name>.spec.ts` |
| Web feature data (pure functions) | `features/<module>/__tests__/<name>.spec.ts` |
| Web view component | `components/<module>/__tests__/<name>.spec.tsx` |
| Web page | `__tests__/<name>-page.spec.tsx` beside `page.tsx` |
| Mobile service | `src/services/<name>.spec.ts` beside the service |
| Mobile feature logic (utils, stores, schema) | `<name>.spec.ts` beside the file |
| Mobile screen | No spec by default; put the logic in a service or util and test it there |
| Mobile repository | Covered through its service spec; use the in-memory SQLite harness in `src/test/` when the queries themselves are the behavior |

Web `services/`, `queries/`, and `store/` have no specs of their own; they are covered through the page spec that mocks the query hooks. Do not add a spec that only re-states a mock.

Note the location difference: API and web use a `__tests__/` folder beside the code; mobile puts `<name>.spec.ts` directly beside the file.

## What each spec covers

- The success path, asserting the returned value and what was passed to the layer below.
- Every error the code can throw, asserted by its user-facing Indonesian message or its HTTP status.
- Tenant scoping (API): the tenant id reaches the repository, and another tenant's data is not returned.
- Edge cases the code has a branch for: empty list, missing optional field, expired token. One test per branch, not one per input value.
- For a bug fix: first a test that fails on the old code, then the fix.

Leave out tests of the framework (that zod rejects a wrong type, that react-query caches), snapshots, and assertions on class names or markup structure.

## Rules for every spec

**Location and name.** File `<name>.spec.ts` or `.spec.tsx`, kebab-case. Never `.test.ts`. API/web: in a `__tests__/` folder beside the code. Mobile: directly beside the code.

**Names describe behavior, in English.** `it("rejects a title longer than the limit")`, not `it("should work")` or `it("test create")`. The `describe` is the function or component name. Strings the user sees stay Indonesian because that is what the code produces.

**Fixtures are builders with overrides.** One function per entity that returns a complete valid object and takes `overrides`, defined at the top of the spec:

```ts
const buildNote = (overrides: Record<string, unknown> = {}) => ({
  id: 5,
  uuid: "note-uuid",
  tenantId: TENANT_ID,
  title: "Catatan belanja",
  content: null,
  ...overrides,
});
```

Each test overrides only the field it is about, so the reader sees what matters. Use realistic Indonesian data (`"Sari"`, `"6281234567890"`, `"Catatan belanja"`), never real customer data or real secrets.

**Reset between tests.** `beforeEach(() => { vi.clearAllMocks(); })` in every `describe` that uses mocks, followed by the default return values that most tests need.

**No real I/O.** No network, no real database, no clock, no randomness. Mock the module boundary (`vi.mock`), stub `fetch` with `vi.stubGlobal`, pin ids with `vi.mock("uuid", ...)`, and pin time with a fixed `Date` passed in or `vi.useFakeTimers()`. Whatever a test stubs or fakes globally, it restores in `afterEach` (`vi.unstubAllGlobals()`, `vi.useRealTimers()`). Mobile's in-memory SQLite harness is the one exception: it is deterministic and local.

**Assert on outcomes.** Returned values, thrown messages, response status and body, the arguments of the call to the next layer, text on screen. Use `toEqual` for a whole value, `toMatchObject` / `expect.objectContaining` when only some fields matter. Do not assert how many times an internal helper ran unless that count is the behavior.

**A failing test is information.** Do not weaken an assertion, add `.skip`, or delete a test to get a green run. If the test is wrong, say why and fix the test; if the code is wrong, fix the code.

## Running

From the app you changed (`apps/api`, `apps/web`, `apps/web-admin`, or `apps/mobile`), after lint and type-check:

```bash
pnpm exec vitest run <path-or-fragment>
```

- `pnpm run test` is watch mode in the web apps and a one-shot run on mobile; use `vitest run` for a reliable one-off check everywhere.
- The argument is a substring of the file path. Route folders may contain `[id]` or `(tabs)`, which zsh expands, so quote the path or pass a fragment without them.
- Spec files are excluded from `type-check` and from Biome, so only running a spec proves it works.
- Before finishing a change that touches shared code (`lib/`, middleware, `types`, `packages/schema`, shared components), run the whole app's suite and read the summary:

```bash
pnpm exec vitest run 2>&1 | grep -E "Test Files|Tests |FAIL|Error"
```

Report the real numbers (files and tests passed or failed). If a spec fails and you cannot fix it, name the spec and the assertion that failed.
