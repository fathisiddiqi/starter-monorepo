import { sql } from "drizzle-orm";
import { pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { primaryKeys, timestamps, tz } from "./columns";

export const userTable = pgTable(
  "users",
  {
    ...primaryKeys(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash"),
    // Null until the owner proves the address. The starter sets it at
    // register; a production app should send a verification email instead.
    emailVerifiedAt: tz("email_verified_at"),
    ...timestamps(),
  },
  (table) => ({
    // Only among live rows: a deleted account keeps its email until its data
    // is deleted for good, and the same address can register again.
    emailUniqueIdx: uniqueIndex("users_email_unique_idx")
      .on(table.email)
      .where(sql`${table.deletedAt} is null`),
  }),
);
