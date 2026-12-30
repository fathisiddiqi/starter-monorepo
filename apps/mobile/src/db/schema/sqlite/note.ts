import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const noteTable = sqliteTable(
  "notes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    uuid: text("uuid").notNull().unique(),
    title: text("title").notNull(),
    content: text("content"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [index("notes_uuid_idx").on(table.uuid)],
);
