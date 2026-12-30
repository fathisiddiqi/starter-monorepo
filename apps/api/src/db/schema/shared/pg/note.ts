import { index, pgTable, text } from "drizzle-orm/pg-core";
import { primaryKeys, timestamps } from "./columns";
import { tenantId } from "./tenant";

// The example module's table. Copy its shape for a new tenant-owned table:
// primaryKeys(), tenantId() with an index, timestamps() for soft delete.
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
