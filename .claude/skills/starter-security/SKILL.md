---
name: starter-security
description: Security rules and vulnerability review for this monorepo (multi-tenant Hono API on Cloudflare Workers with Postgres, Next.js web apps, Expo mobile app). Use when writing or reviewing code that touches authentication, sessions, the tenant boundary, webhooks and signatures, secrets and tokens, file upload or download, outbound requests to URLs from outside, OAuth flows, logging, or anything that renders or redirects from user-controlled input — and whenever asked to check code for vulnerabilities, do a security review, or audit a change before it ships.
---

# starter security

The API stores the data of many tenants in one database. The worst outcomes are, in order: one tenant reading or changing another tenant's data, an outsider acting as a tenant (forged session or forged webhook), and a leaked secret. Every rule here protects against one of those.

The repo already has one safe way to do each sensitive thing. Use it instead of writing a new one. For how to hunt for problems in existing code and how to report them, read [references/review.md](references/review.md).

## The tenant boundary

- **The tenant comes from the session, never from the client.** `tenantMiddleware` resolves it from the authenticated user and sets `c.var.tenant`. Never read a tenant id from a path, query, body, or header and trust it.
- **Every repository query on tenant-owned data filters by `tenantId` and `isNull(deletedAt)`.** There is no row-level security behind it. `api/__tests__/tenant-isolation.spec.ts` fails when a function skips the filter; an exception needs a written reason that explains why it is safe.
- **Look up by uuid and tenant together.** `getNoteByUuidRepository(db, tenantId, uuid)`, never by uuid alone. A uuid is not a secret: it appears in URLs and responses.
- **Check ownership of every id in the payload, not only the one in the path.** When a request references another record by id, each referenced id must be loaded through a tenant-scoped query before it is used. This is the most common way the boundary breaks.
- **A missing or foreign record is "not found".** Return the same `NotFoundError` for both, so the response does not reveal that the id exists in another tenant.
- **Numeric ids never leave the API.** Responses expose the uuid as `id`.
- **When you add events from outside** (webhooks, callbacks), resolve their tenant from a verified identifier, after the signature check, and never from a tenant id inside the payload.

## Authentication and sessions

- Routes are private by default: mount them behind `authMiddleware` and, for tenant data, `tenantMiddleware`. A public route is a deliberate decision with a comment saying what protects it instead.
- Session and reset tokens are random (`generateSecureToken`), stored only as a hash (`hashToken`), and expire. Never store or log the raw token, and never compare tokens with `===` on stored plaintext.
- Passwords are hashed with bcrypt through the existing helper. Never log them, return them, or include `passwordHash` in a response type.
- Login, registration, and password reset answer the same way whether or not the account exists. "Email tidak terdaftar" on a reset request tells an attacker who has an account.
- A link that must work without a session (a reset link, a share link) carries a signed, short-lived token scoped to one resource, and the handler verifies it before touching anything.

## Webhooks and signatures (when you add them)

- Verify the signature over the **raw body**, before parsing it, with a constant-time HMAC compare. Never re-serialize parsed JSON to verify.
- **An unset secret must reject, not accept.** An empty key still produces a valid HMAC, so check that the secret is configured before verifying.
- Each provider gets its own route, secret, and signature header. Do not add a fallback that tries several secrets or skips verification in development.
- A verified payload is still untrusted data: its ids, phone numbers, names, and URLs come from a third party and from that party's users. Validate shape, and treat text as text.
- Deliveries repeat. Processing must be idempotent on the provider's event id, so a replay cannot duplicate a record.
- OAuth callbacks verify the `state` they issued (signed, bound to the user, short-lived) before exchanging the code.

## Secrets and tokens

- Secrets live in environment bindings and are read through `c.env` / `env`. Never hardcode one, commit one, put one in a fixture, or copy one into a comment. `.env` and `wrangler.json` secrets are referred to by name; never print their values.
- Tokens for third parties kept in the database are encrypted at rest and opened only where they are used. Never store one in plaintext or return one to the web.
- **Send a credential only to the host it belongs to.** When a URL comes from a payload, attach an API key only after checking the hostname.
- Nothing secret goes in a `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` variable: those ship to every browser and every app install. The web holds only public configuration in `lib/public-env.ts`.
- Compare secrets and signatures in constant time, never with `===`.
- Use `crypto` randomness for anything a person must not guess. `Math.random()` is for UI only.

## Input and output

- Validate every request with the zod schema at the route (the validator hook). Give strings a maximum length, arrays a maximum size, numbers a range, and pagination a capped `limit`. Unbounded input is a denial-of-service and a cost problem on a pay-per-request platform.
- Build queries with Drizzle operators. In a `sql` template, interpolate values (`${value}` becomes a parameter) and never build SQL by string concatenation or pass user input to `sql.raw`. Sort columns and directions come from a fixed allowlist, not from the request.
- User-facing errors are short Indonesian messages that say what the user can do. Never return a stack trace, a database error, a provider's raw response, or a secret in an error. Internal detail goes to the log.
- Responses are built by an explicit mapper to the response schema. Never spread a database row into a response; new columns would leak automatically.

## Files and outbound requests

- A file key is built by the server from the tenant and a generated id. Never accept a key or path from the client, and never serve an object without checking that its key belongs to the tenant or to the verified token.
- Check size and content type before storing. Serve stored files with their recorded content type, `Cache-Control: private, no-store` for private ones, and never as HTML from the API origin.
- Fetching a URL that came from outside (a webhook payload, a user-supplied link) is a request made with the server's reach. Require `https`, cap the size you read, and attach no credentials unless the host is verified.

## Logging

- Never log passwords, tokens, signatures, API keys, `Authorization` headers, or full request bodies of auth routes.
- Customer data is logged only when needed to diagnose, and then as an id or a masked value.
- Log the tenant id and request id with security-relevant events (rejected signature, failed login, denied access) so they can be traced.

## Web

- React escapes text. `dangerouslySetInnerHTML` is used only for content the project authored (static content, inline theme scripts), never for anything a user or an API response wrote.
- A redirect target (`window.location.href = ...`, `router.push(...)`) built from a query parameter or an API response must be a relative path or a host on a known list. An unchecked `?redirect=` is an open redirect and, with a `javascript:` URL, script execution.
- Links to user-supplied URLs use `rel="noopener noreferrer"` and only `http(s)` schemes.
- The web hides what the user may not see for convenience only. Every permission is enforced again in the API.

## Mobile

- The local database is on the user's device and holds only that user's data; the boundary to protect is the device itself and anything that leaves it.
- When the app talks to the API or a cloud service, store tokens in `expo-secure-store`, never in AsyncStorage, zustand persistence, or a plain file. Never log a token.
- Nothing secret goes in `EXPO_PUBLIC_*` variables or `app.config.ts` `extra`: both ship inside the app bundle.
- If a field is sensitive enough that a stolen device backup matters (health, finance detail), encrypt it before writing it to SQLite and keep the key in the secure store.

## When you find or create a risk

- Fix it in the same change if it is in the code you are touching. If it is elsewhere, do not silently refactor: report it with the location, the concrete scenario, and the fix.
- Add a spec that fails without the protection: the forged signature, the other tenant's id, the expired token. See the `starter-testing` skill.
- Never weaken a check to make something work ("skip verification locally", "allow all origins for now"). If a protection blocks legitimate use, say so and let the user decide.
- If you come across a live secret in code, history, logs, or output, say so immediately, without repeating the value, and recommend rotating it. Deleting the line does not un-leak it.
