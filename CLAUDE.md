# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Project Overview

This monorepo was bootstrapped from **starter-monorepo**. Replace this paragraph with what the product does. Run `pnpm run init` once to personalize it: it renames the `@starter/*` package scope and lets you pick which apps to keep.

## Repository structure

| Workspace | Stack | Dev |
| --- | --- | --- |
| `apps/api` | Hono on Cloudflare Workers, Drizzle on Postgres (Hyperdrive), zod v4 | `pnpm run dev:api` (port 8787) |
| `apps/web` | Next.js 16 (vinext on Cloudflare), Tailwind v4, shadcn/ui, react-query, zustand | `pnpm run dev:web` (port 9000) |
| `apps/web-admin` | Same stack as web, internal admin console | `pnpm run dev:web-admin` (port 9001) |
| `apps/mobile` | Expo + expo-router, uniwind, local drizzle on expo-sqlite, lingui | `pnpm run dev:mobile:ios` / `dev:mobile:android` |
| `apps/blog` | Astro + MDX + Tailwind v4 | `pnpm run dev:blog` (port 9002) |
| `packages/schema` | Shared zod schemas (`@starter/schema`), source-only | — |
| `packages/biome`, `packages/typescript-config` | Shared tool configs | — |

## Conventions

The house conventions live in `.claude/skills/starter-*`. **Invoke the relevant skill before writing code**; do not code from generic defaults:

- `starter-code-style` — API, web, web-admin, shared schema
- `starter-mobile-code-style` — apps/mobile
- `starter-testing` — every spec
- `starter-database` — tables, queries, migrations (Postgres and the mobile SQLite)
- `starter-security` — anything touching auth, tenants, secrets, uploads, outbound requests
- `starter-ui-audit` — checking web screens in a real browser
- `starter-task` — the orchestration workflow for non-trivial tasks

The reference module is `notes`, implemented end to end on every side. When in doubt, copy its shape.

Key rules that bear repeating:

- kebab-case file names, always.
- Code, comments, logs, internal errors: English. Everything a user reads: Indonesian.
- Request/response shapes live once in `packages/schema`; types come from `z.infer`.
- Tables carry a numeric `id` (internal) and a text `uuid` (exposed as `id`). The numeric id never leaves the API.
- Every API query on tenant-owned data filters by `tenantId` and `deletedAt`.
- zod is v4; never use v3 APIs.

## Setup

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # fill in the database URL
pnpm run dev                              # or the per-app dev:* scripts above
```

Run `pnpm run test` after linting and formatting. `pnpm run type-check` covers every workspace.

## Commit style

- Conventional commits, imperative mood, present tense: `feat: add note search`.
- Branches: `<type>/<app>--<name>` where `type` ∈ feat/fix/chore/docs/style/refactor/test and `app` ∈ web/api/web-admin/mobile/blog/all. Example: `feat/api--note-attachments`.

## Important

- Do not run `pnpm run build`, any `deploy*` script, or EAS builds.
- Do not run `git commit` or `git push` unless the user asked for it in this session.
- You may run `pnpm run db:generate` and `pnpm run db:migrate` in `apps/api` when a table changes. Read the generated SQL before migrating. Run `db:migrate` only against the development database in `apps/api/.env`; staging and production are migrated by the deploy workflow.
- For a mobile table change, run `pnpm run db:generate` in `apps/mobile`; it also regenerates `src/db/migrations.ts`.
- Never edit generated files by hand: `apps/api/src/db/generated-pg/**`, `apps/api/worker-configuration.d.ts`, `apps/mobile/drizzle/**`, `apps/mobile/src/db/migrations.ts`. (The lingui catalogs in `apps/mobile/src/locales/*/messages.ts` are hand-maintained — edit both `en` and `id` together.)
- Never print values from `.env` or `wrangler.json`; refer to variables by name.
