import { and, eq, isNull } from "drizzle-orm";
import { tenantTable } from "@/db/schema/shared";
import type { DatabaseContext } from "@/types";

export const getTenantByOwnerIdRepository = async (
  db: DatabaseContext,
  ownerId: number,
) => {
  return db.query.tenantTable.findFirst({
    where: and(eq(tenantTable.ownerId, ownerId), isNull(tenantTable.deletedAt)),
  });
};

export const createTenantRepository = async (
  db: DatabaseContext,
  data: typeof tenantTable.$inferInsert,
) => {
  const [tenant] = await db.insert(tenantTable).values(data).returning();
  return tenant;
};
