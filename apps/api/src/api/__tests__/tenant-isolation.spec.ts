import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Tenants are isolated in the application, not by row-level security, so a
 * repository query that forgets the tenant filter leaks data across tenants.
 * This guard fails the build when a repository function on tenant-owned data
 * does not take the tenant into account.
 */

const API_DIR = path.resolve(__dirname, "..");

// Modules whose tables are keyed by the user, not by a tenant.
const USER_SCOPED_MODULES = new Set(["auth"]);

// Every exception is deliberate; the reason is part of the entry.
const ALLOWED_WITHOUT_TENANT: Record<string, string> = {
  getTenantByOwnerIdRepository: "resolves the tenant from the session user",
  createTenantRepository: "creates the tenant",
};

// Inserts whose payload type requires tenantId.
const INSERT_WITH_TENANT_ID = /^(create|upsert)\w+Repository$/;

const repositoryFunctions = () => {
  const found: { module: string; name: string; source: string }[] = [];

  for (const module of readdirSync(API_DIR, { withFileTypes: true })) {
    if (!module.isDirectory() || USER_SCOPED_MODULES.has(module.name)) continue;

    let content: string;
    try {
      content = readFileSync(
        path.join(API_DIR, module.name, "repository.ts"),
        "utf8",
      );
    } catch {
      continue;
    }

    const chunks = content.split(/^export const /m).slice(1);
    for (const chunk of chunks) {
      const name = chunk.slice(0, chunk.indexOf(" "));
      found.push({ module: module.name, name, source: chunk });
    }
  }

  return found;
};

describe("tenant isolation", () => {
  const functions = repositoryFunctions();

  it("finds the repositories it is meant to guard", () => {
    const modules = new Set(functions.map((fn) => fn.module));

    // Add every new module with a repository here, so the guard reads it.
    expect([...modules].sort()).toEqual(["notes", "tenants"]);
  });

  it("requires every tenant-owned query to filter by tenantId", () => {
    const unscoped = functions
      .filter((fn) => !(fn.name in ALLOWED_WITHOUT_TENANT))
      .filter((fn) => !INSERT_WITH_TENANT_ID.test(fn.name))
      .filter((fn) => !/\btenantId\b/.test(fn.source))
      .map((fn) => `${fn.module}/${fn.name}`);

    expect(unscoped).toEqual([]);
  });

  it("keeps the exception list free of stale entries", () => {
    const names = new Set(functions.map((fn) => fn.name));
    const stale = Object.keys(ALLOWED_WITHOUT_TENANT).filter(
      (name) => !names.has(name),
    );

    expect(stale).toEqual([]);
  });
});
