import { and, eq, gt, isNull } from "drizzle-orm";
import { sessionTable, userTable } from "@/db/schema/shared";
import type { DatabaseContext } from "@/types";

export const getUserByEmailRepository = async (
  db: DatabaseContext,
  email: string,
) => {
  return db.query.userTable.findFirst({
    where: and(eq(userTable.email, email), isNull(userTable.deletedAt)),
  });
};

export const createUserRepository = async (
  db: DatabaseContext,
  data: typeof userTable.$inferInsert,
) => {
  const [user] = await db.insert(userTable).values(data).returning();
  return user;
};

export const createSessionRepository = async (
  db: DatabaseContext,
  data: typeof sessionTable.$inferInsert,
) => {
  const [session] = await db.insert(sessionTable).values(data).returning();
  return session;
};

export const getActiveSessionByTokenHashRepository = async (
  db: DatabaseContext,
  tokenHash: string,
  now: Date,
) => {
  return db.query.sessionTable.findFirst({
    where: and(
      eq(sessionTable.tokenHash, tokenHash),
      gt(sessionTable.expiresAt, now),
      isNull(sessionTable.deletedAt),
    ),
    with: { user: true },
  });
};

export const touchSessionRepository = async (
  db: DatabaseContext,
  id: number,
  lastUsedAt: Date,
) => {
  await db
    .update(sessionTable)
    .set({ lastUsedAt })
    .where(eq(sessionTable.id, id));
};

export const revokeSessionRepository = async (
  db: DatabaseContext,
  id: number,
  now: Date,
) => {
  await db
    .update(sessionTable)
    .set({ deletedAt: now })
    .where(eq(sessionTable.id, id));
};
