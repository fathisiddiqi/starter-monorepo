# Reviewing code for vulnerabilities

Use this when asked to check a change or an area for security problems. The rules being checked are in the skill's `SKILL.md`.

## Method

Grep finds candidates; reading finds vulnerabilities. For each candidate, trace the data: where does the value come from (who controls it), what checks does it pass, where does it end up. A finding is real only when you can state who the attacker is, what they send, and what they get.

1. **Scope.** For a change: `git status --short`, `git diff HEAD`, and every untracked file. For an area: the module's `index.ts`, `service.ts`, `repository.ts`, and its callers.
2. **Map the entry points** in scope: routes (and which middleware guards each), webhook handlers, OAuth callbacks, pages that read URL parameters, mobile code that talks to the network.
3. **Walk each entry point** through the questions below.
4. **Confirm or downgrade.** Try to prove each suspicion by reading the code path or by running a spec. Say which findings you confirmed and which you could not.

## Questions for each entry point

| Area | Ask |
| --- | --- |
| Access | Is it behind `authMiddleware` and `tenantMiddleware`? If not, what protects it, and is that verified before any work? |
| Tenant | Does every id from the path, query, and body reach a query that also filters by the session's tenant? What about ids nested in arrays? |
| Input | Is there a zod schema with bounds? Can a huge string, a huge array, or a huge `limit` get through? |
| Query | Any `sql.raw`, string-built SQL, or client-chosen column name? |
| Output | Is the response an explicit mapper? Could it include a hash, a token, a numeric id, or another tenant's row? |
| Errors | Does the error differ between "does not exist" and "belongs to someone else", or between "wrong password" and "no such account"? |
| Signature | Raw body, constant-time compare, rejects when the secret is unset, rejects a signature for a different body? |
| Replay | What happens when the same event or request arrives twice, or two arrive at once? |
| Secrets | Is a secret logged, returned, stored unencrypted, or sent to a host taken from input? |
| Files | Who chooses the key? Can a request read or overwrite another tenant's object? Size and type limits? |
| Outbound | Is a URL from outside fetched? With which headers, and with what size limit? |
| Web | Is user-controlled text rendered as HTML, or used as a redirect target or link `href`? |
| Mobile | Is a token stored outside `expo-secure-store`? Does anything secret live in `EXPO_PUBLIC_*` or `app.config.ts`? |

## Starting points for the search

Run from the repo root. Each lists candidates to read, not findings.

```bash
# Routes and what guards them
grep -rnE "\.(get|post|put|patch|delete)\(" apps/api/src/api --include="index.ts"
grep -rnE "authMiddleware|tenantMiddleware" apps/api/src/api --include="index.ts"

# Repository functions that take no tenant
grep -nE "^export const \w+Repository" apps/api/src/api/*/repository.ts

# Raw SQL
grep -rnE "sql\.raw|sql\`" apps/api/src --include="*.ts" | grep -v __tests__

# Outbound requests and where their URL comes from
grep -rnE "fetch\(" apps/api/src --include="*.ts" | grep -v __tests__

# Comparisons and randomness that should be cryptographic
grep -rnE "Math\.random|=== *(token|secret|signature)|(token|secret|signature) *===" apps --include="*.ts" --include="*.tsx" | grep -v node_modules

# Logging of sensitive values
grep -rnE "logger\.\w+\(|console\.\w+\(" apps/api/src --include="*.ts" | grep -v __tests__ | grep -iE "token|secret|password|authorization|signature|body|payload"

# Web: HTML injection, redirects, storage
grep -rnE "dangerouslySetInnerHTML|window\.location\.(href|assign|replace)|localStorage|document\.cookie" apps/web/src --include="*.ts" --include="*.tsx" | grep -v __tests__

# Mobile: token storage and shipped config
grep -rnE "AsyncStorage|EXPO_PUBLIC_" apps/mobile/src --include="*.ts" --include="*.tsx" | grep -iE "token|secret|key"

# Secrets that should not be in the repo (names only; never print matches from .env)
git ls-files | grep -iE "\.env|wrangler\.json|\.pem$|\.key$"
```

Also run the guards the repo already has, from `apps/api`:

```bash
pnpm exec vitest run tenant-isolation
```

## Severity

| Level | Meaning | Examples |
| --- | --- | --- |
| Critical | An outsider or another tenant gets data or control, with no special condition | Query without the tenant filter on a reachable route; webhook accepted without a valid signature; secret committed |
| High | Same impact, but needs a condition the attacker can plausibly meet | Nested id not ownership-checked; token valid forever; credential sent to a URL from a payload |
| Medium | Limited leak or abuse, or defence missing where another layer still holds | Account enumeration; unbounded input; sensitive value in logs |
| Low | Hardening with no direct exploit | Missing header, overly broad error detail |

Do not inflate. A missing best practice with no path to harm is Low, and saying so keeps the Critical findings credible.

## Report

Most severe first. For each finding:

- **Title and severity.**
- **Location** as `path:line`.
- **Scenario**: who the attacker is, what they send, what they get. One or two sentences, concrete.
- **Fix**: the existing helper or pattern to use.
- **Status**: confirmed (how) or unconfirmed (what would confirm it).

Then list what you reviewed and found sound, and what was out of scope or could not be assessed. If you found nothing, say so and say what you checked.

Rules for the report itself:

- Never include a secret's value, even partially. Name the file, line, and variable.
- Do not publish working exploit code for a live weakness; the scenario and the fix are enough.
- Do not change code while reviewing unless asked to fix. When asked to fix, add the spec that proves the hole is closed.
