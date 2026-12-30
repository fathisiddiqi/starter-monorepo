---
name: starter-code-style
description: House conventions for writing code in this monorepo (Hono API, Next.js web and web-admin, shared zod schema). Use before writing, editing, refactoring, or reviewing any TypeScript in apps/api, apps/web, apps/web-admin, or packages/schema — new endpoints, services, repositories, DB tables, pages, components, queries, forms, and their tests — so the result matches the patterns already in the repo instead of generic defaults. For apps/mobile use the starter-mobile-code-style skill.
---

# starter code style

The repo already has one way of doing each thing. Your job is to extend those patterns, not to bring in better-looking ones from elsewhere. When a rule here does not cover your case, open the nearest sibling module and copy its shape. The reference module is `notes` end to end: shared schema in `packages/schema/note.ts`, API module in `apps/api/src/api/notes`, web flow in `apps/web` (service, queries, feature data, view, page).

Read the reference for the side you are touching before writing code:

- API, database, shared schema: [references/backend.md](references/backend.md)
- web and web-admin: [references/frontend.md](references/frontend.md)
- mobile: the `starter-mobile-code-style` skill

A feature that spans both is built in this order: shared schema, DB table, repository, service, route, web service, web queries, feature data, view component, page. Tests are written alongside each layer, following the `starter-testing` skill.

## Rules that apply everywhere

**Scope.** Change what the task needs and nothing else. No drive-by refactors, no new abstractions for a single caller, no new dependencies when an installed one does the job, no speculative options or config. YAGNI and KISS are project rules.

**File names.** kebab-case always: `note-list-view.tsx`, `note-list-data.ts`. Never camelCase or PascalCase file names. Inside an API module the files have fixed names (`index.ts`, `service.ts`, `repository.ts`, `schema.ts`).

**Language.** Code, identifiers, comments, logs, and internal errors are English. Everything a user can read is Indonesian: UI copy, toasts, zod validation messages, OpenAPI descriptions, and errors thrown from services.

**Types come from zod.** Request and response shapes are defined once in `packages/schema` and imported as `@starter/schema` by the API, web, and web-admin. Derive types with `z.infer` (or `z.input` for query params with defaults). Do not hand-write an interface that duplicates a schema. Zod is v4: use `z.flattenError(err)`, `z.ZodSafeParseResult`, and other v4 APIs, never v3 ones.

**IDs.** Tables have a numeric `id` and a text `uuid`. The numeric id never leaves the API. Routes, responses, and the web only know the uuid, exposed under the name `id`.

**Time and money.** In the database, timestamps are `timestamptz` (UTC) and money is `numeric`. In API requests and responses, timestamps are epoch milliseconds and money is a plain number; the service mapper converts.

**Imports.** Use the `@/` alias for anything outside the current folder and `./` for siblings in the same module. Use `import type` for type-only imports. Biome sorts imports, so do not hand-arrange them.

**Formatting.** Biome: 2 spaces, double quotes, semicolons, trailing commas. Do not add `biome-ignore` or `@ts-ignore` to get past a check; fix the cause. `any` is tolerated in the API (lint rule is off there) for Hono casts and test mocks, but is not a substitute for a type you can infer.

**Comments.** Rare. Write one only for a constraint the code cannot show. No comments that narrate what the next line does.

## Things you must not do

- Run `pnpm run build`, any `deploy*` script, or `git commit` unless the user asked. `db:generate` and `db:migrate` are allowed for a table change, the last only against the development database; see "Migrations" in the `starter-database` skill.
- Edit generated files: `apps/api/src/db/generated-pg/**`, `worker-configuration.d.ts`, `apps/mobile/src/db/migrations.ts`, `apps/mobile/drizzle/**`.
- Edit `apps/web/src/components/ui/*` shadcn primitives to fit one screen. Compose them, or add a variant only if several screens need it.
- Ship a web design change that only works on desktop. Every change is built mobile-first, loses no control or information on a phone, and is checked at phone width (about 375px) as well as desktop before it is called done; see "Styling" in the frontend reference.
- Build web UI from anything but the shadcn components in `components/ui`. Every button, input, dropdown, date picker, dialog, tab, badge, and table is the shadcn one: no native `<select>` or `<input type="date">`, no hand-rolled `<button>` or modal, no other UI library. If the component does not exist yet, add it to `components/ui` in our style first, then use it; see "Components" in the frontend reference.

## Verify before saying you are done

Run these from the app you changed (`apps/api`, `apps/web`, or `apps/web-admin`), in this order:

```bash
pnpm run lint:fix
pnpm run type-check
pnpm exec vitest run <path-to-the-specs-you-touched>
```

For a change that touches what the web looks like, also open the screen in the browser at phone width (about 375px) and at desktop width. Specs run in jsdom, which applies no CSS, so they cannot tell you that a control is hidden or a row overflows on a phone.

`pnpm run test` starts vitest in watch mode, so use `vitest run` for a one-off check. Spec files are excluded from `type-check` and mostly from Biome, so a passing lint says nothing about a spec; it has to be run. Report the real output. If something fails and you cannot fix it, say which check failed and why.
