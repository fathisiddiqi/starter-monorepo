import { relations } from "drizzle-orm";
import { bigint, index, pgTable, text } from "drizzle-orm/pg-core";
import { primaryKeys, timestamps, tz } from "./columns";
import { userTable } from "./user";

export const sessionTable = pgTable(
  "sessions",
  {
    ...primaryKeys(),
    userId: bigint("user_id", { mode: "number" })
      .references(() => userTable.id)
      .notNull(),
    tokenHash: text("token_hash").unique().notNull(),
    expiresAt: tz("expires_at").notNull(),
    lastUsedAt: tz("last_used_at").notNull(),
    userAgent: text("user_agent"),
    ...timestamps(),
  },
  (table) => ({
    userIdIdx: index("sessions_user_id_idx").on(table.userId),
  }),
);

export const sessionRelations = relations(sessionTable, ({ one }) => ({
  user: one(userTable, {
    fields: [sessionTable.userId],
    references: [userTable.id],
  }),
}));
