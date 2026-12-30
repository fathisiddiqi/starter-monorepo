import { relations } from "drizzle-orm";
import { bigint, index, pgTable, text } from "drizzle-orm/pg-core";
import { primaryKeys, timestamps } from "./columns";
import { userTable } from "./user";

export const tenantTable = pgTable(
  "tenants",
  {
    ...primaryKeys(),
    ownerId: bigint("owner_id", { mode: "number" })
      .references(() => userTable.id)
      .notNull(),
    name: text("name").notNull(),
    ...timestamps(),
  },
  (table) => ({
    ownerIdIdx: index("tenants_owner_id_idx").on(table.ownerId),
  }),
);

export const tenantRelations = relations(tenantTable, ({ one }) => ({
  owner: one(userTable, {
    fields: [tenantTable.ownerId],
    references: [userTable.id],
  }),
}));

// Every tenant-owned table carries this column, plus an index on it. Tenants
// are isolated in the application, not by row-level security.
export const tenantId = () =>
  bigint("tenant_id", { mode: "number" })
    .references(() => tenantTable.id)
    .notNull();
