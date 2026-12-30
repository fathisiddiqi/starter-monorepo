# starter-monorepo

A full-stack monorepo boilerplate: Hono API on Cloudflare Workers, Next.js web apps, an Astro blog, and an Expo mobile app — sharing zod schemas, TypeScript configs, and Biome configs through workspace packages. The architecture follows a strict layering per app and ships with Claude Code skills and agents that teach the conventions.

## Getting Started

Three ways to start a project from this starter:

```bash
# 1. npx — download, rename, and pick apps in one command
npx github:fathisiddiqi/starter-monorepo my-app --apps api,web,mobile
cd my-app && pnpm install

# 2. GitHub template — new repo first, then personalize
gh repo create my-app --template fathisiddiqi/starter-monorepo --private --clone
cd my-app && pnpm run init && pnpm install

# 3. Plain copy
cp -R starter-monorepo my-app && cd my-app && pnpm run init && pnpm install
```

The init script renames the `@starter/*` scope, worker names, and bundle ids, deletes the apps you did not pick, renames the `.claude/skills/starter-*` skills, and removes itself. It prompts interactively, or runs headless with flags — which is the form AI agents and CI should use:

```bash
node scripts/init.mjs --name my-app --apps api,web,mobile   # no prompts
node scripts/init.mjs --name my-app --apps all
```

Apps available: `api`, `web`, `web-admin`, `blog`, `mobile`.

### Configure environment

```bash
cp apps/api/.env.example apps/api/.env       # database URL and secrets
cp apps/web/.env.example apps/web/.env       # if missing
```

For the API you need a Postgres database (for example Neon) and, on Cloudflare, a Hyperdrive binding. Locally `wrangler dev` reads `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_POSTGRES_DATABASE_MAIN_URL`.

```bash
cd apps/api
pnpm run db:generate   # generate the initial migration from the schema
pnpm run db:migrate    # run it against the development database
```

### Run development servers

```bash
pnpm run dev                 # api (8787), web (9000), web-admin (9001), blog (9002)
pnpm run dev:mobile:ios      # Expo on the iOS simulator
pnpm run dev:mobile:android  # Expo on an Android device/emulator
```

## For AI Agents

Everything here is scriptable — no step needs a human at a prompt.

**Bootstrap a new project (headless):**

```bash
npx -y github:fathisiddiqi/starter-monorepo <dir> --name <kebab-name> --apps api,web,mobile
cd <dir> && pnpm install
```

`--apps` takes any of `api,web,web-admin,blog,mobile` or `all`. Omitting `--name` derives it from `<dir>`. Inside an already-copied template, the equivalent is `node scripts/init.mjs --name <x> --apps <list>`.

**After bootstrap, in order:**

1. `pnpm install`
2. If `api` was picked: `cp apps/api/.env.example apps/api/.env`, fill `POSTGRES_DATABASE_MAIN_URL` and the `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_*` twin, then `cd apps/api && pnpm run db:generate && pnpm run db:migrate`
3. Verify the baseline is green: `pnpm run lint && pnpm run type-check && pnpm run test`

**When writing code,** read the matching skill in `.claude/skills/` first — they are plain markdown and define the house conventions (after init they are renamed `<project>-*`):

| Touching | Read |
| --- | --- |
| `apps/api`, `apps/web*`, `packages/schema` | `*-code-style` (+ its `references/`) |
| `apps/mobile` | `*-mobile-code-style` |
| any `*.spec.ts(x)` | `*-testing` |
| tables, repositories, migrations | `*-database` |
| auth, tenancy, secrets, uploads | `*-security` |

**Guardrails:** never edit generated files (`apps/api/src/db/generated-pg/**`, `worker-configuration.d.ts`, `apps/mobile/src/db/migrations.ts`, `apps/mobile/drizzle/**`); never run `pnpm run build` or `deploy*` scripts; `pnpm run test` is already non-watch, but inside an app use `pnpm exec vitest run` (plain `test` there is watch mode and never exits).

**Done means:** `pnpm run lint`, `pnpm run type-check`, and the touched app's `pnpm exec vitest run` all pass, with real output to show for it.

## Repository Structure

```
apps/
  api/        Hono on Cloudflare Workers, Drizzle on Postgres (Hyperdrive)
  web/        Next.js 16 (vinext on Vite), Tailwind v4, shadcn/ui, react-query
  web-admin/  Internal admin console, same stack as web, trimmed
  blog/       Astro + MDX, deployed with Wrangler
  mobile/     Expo + expo-router, uniwind, local-first Drizzle on expo-sqlite
packages/
  schema/             Shared zod schemas (DTOs, responses) — source-only
  biome/              Shared Biome configs (hono, nextjs, astro)
  typescript-config/  Shared tsconfigs (base, hono, nextjs, react-library)
.claude/
  skills/   starter-code-style, starter-mobile-code-style, starter-testing,
            starter-database, starter-security, starter-task, starter-ui-audit
  agents/   fullstack-engineer, reviewer, ui-auditor, security-auditor,
            git-publisher
```

## Architecture

**The example module is `notes`** — it runs through every layer and is the shape every new module copies:

- `packages/schema/note.ts` — shared zod request/response schemas
- `apps/api/src/db/schema/shared/pg/note.ts` — table (numeric `id` + public `uuid`, `tenant_id`, soft delete)
- `apps/api/src/api/notes/` — `index.ts` (routes) → `service.ts` (rules, response mapping) → `repository.ts` (Drizzle, tenant-filtered)
- `apps/web/src/{services,queries,features,components}/notes*` — axios service → react-query hooks → pure data shaping → view
- `apps/mobile/src/{db,schema,services,queries,screens}` — the local-first 4-layer slice on expo-sqlite

Key invariants:

- Tenants are isolated by `tenant_id` filters in every repository query (a guard spec fails when one is missing). The tenant comes from the session, never from the client.
- Numeric ids never leave the API; responses expose the `uuid` as `id`.
- Deletes are soft (`deleted_at`); multiple writes share one transaction.
- User-facing text is Indonesian; code, comments, and internal errors are English.

## Common Commands

```bash
pnpm run lint / lint:fix / format   # biome (eslint on mobile)
pnpm run type-check                 # tsc across all workspaces
pnpm run test                       # vitest, all apps
pnpm run build                      # turbo build (CI/deploy only)
```

## Claude Code

Conventions live in `.claude/skills/starter-*` and are wired into the agents in `.claude/agents/` (fullstack-engineer, reviewer, ui-auditor, security-auditor, git-publisher) — both travel with every project made from this starter, renamed to the project. Hand a task to the `starter-task` skill (`/starter-task <task>`) to run the implement → review → audit → publish pipeline. `CLAUDE.md` is the entry point Claude Code loads automatically.

## Notes

- Commits follow conventional commits on branches named `<type>/<app>--<name>` (app: `api`, `web`, `web-admin`, `mobile`, `blog`, `all`).
- Never edit generated files: `apps/api/src/db/generated-pg/**`, `worker-configuration.d.ts`, `apps/mobile/src/db/migrations.ts`, `apps/mobile/drizzle/**`.
- Deploys run from CI or by hand with `pnpm run deploy:<app>:<env>`; migrations for staging/production belong to the deploy workflow.
