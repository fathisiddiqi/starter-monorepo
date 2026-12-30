import { bigserial, numeric, text, timestamp } from "drizzle-orm/pg-core";

export const money = (name: string) =>
  numeric(name, { precision: 14, scale: 2, mode: "number" });

export const tz = (name: string) =>
  timestamp(name, { withTimezone: true, mode: "date" });

// Functions on purpose: a shared column object would make Drizzle name every
// table's uuid constraint after the first table that used it.
export const primaryKeys = () => ({
  id: bigserial("id", { mode: "number" }).primaryKey(),
  uuid: text("uuid").unique().notNull(),
});

export const timestamps = () => ({
  createdAt: tz("created_at").notNull().defaultNow(),
  updatedAt: tz("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
  deletedAt: tz("deleted_at"),
});
