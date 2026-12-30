import type { SQL } from "drizzle-orm";
import { getTableConfig, PgDialect, type PgTable } from "drizzle-orm/pg-core";
import * as schema from "../schema/shared/pg";

const tables = Object.values(schema).filter(
  (value): value is PgTable =>
    typeof value === "object" &&
    value !== null &&
    Symbol.for("drizzle:IsDrizzleTable") in value,
);

describe("Database schema", () => {
  it("defines every table", () => {
    // Update the count when a table is added or removed.
    expect(tables.length).toBe(4);
  });

  it("gives every unique constraint and index a name used only once", () => {
    const names = tables.flatMap((table) => {
      const config = getTableConfig(table);
      return [
        ...config.columns
          .filter((column) => column.isUnique)
          .map((column) => column.uniqueName),
        ...config.indexes.map((index) => index.config.name),
      ];
    });

    const duplicates = names.filter(
      (name, position) => names.indexOf(name) !== position,
    );

    expect(duplicates).toEqual([]);
  });

  // A deleted account keeps its row, so the index must not stop the same
  // email from registering again.
  it("keeps users unique only among rows that are not deleted", () => {
    const users = tables.find((item) => getTableConfig(item).name === "users");
    const config = getTableConfig(users as PgTable);
    const index = config.indexes.find(
      (item) => item.config.name === "users_email_unique_idx",
    );
    const where = new PgDialect().sqlToQuery(index?.config.where as SQL).sql;

    expect(index?.config.unique).toBe(true);
    expect(where).toBe('"users"."deleted_at" is null');
  });

  it("has no unique constraint on the user email besides the one among live rows", () => {
    const users = tables.find((item) => getTableConfig(item).name === "users");
    const email = getTableConfig(users as PgTable).columns.find(
      (column) => column.name === "email",
    );

    expect(email?.isUnique).toBe(false);
  });

  it("indexes every tenant-owned table by tenant", () => {
    const tenantOwned = tables.filter((table) =>
      getTableConfig(table).columns.some(
        (column) => column.name === "tenant_id",
      ),
    );

    expect(tenantOwned.length).toBeGreaterThan(0);
    for (const table of tenantOwned) {
      const config = getTableConfig(table);
      const index = config.indexes.find(
        (item) => item.config.name === `${config.name}_tenant_id_idx`,
      );

      expect(index).toBeDefined();
    }
  });

  it("names the uuid constraint after its own table", () => {
    for (const table of tables) {
      const config = getTableConfig(table);
      const uuid = config.columns.find((column) => column.name === "uuid");

      if (uuid) {
        expect(uuid.uniqueName).toBe(`${config.name}_uuid_unique`);
      }
    }
  });
});
