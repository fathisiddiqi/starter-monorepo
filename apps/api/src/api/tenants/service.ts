import type { DatabaseContext } from "@/types";
import { getTenantByOwnerIdRepository } from "./repository";
import { type TenantRow, tenantResponseSchema } from "./schema";

export const toTenantResponse = (tenant: TenantRow) =>
  tenantResponseSchema.parse({
    id: tenant.uuid,
    name: tenant.name,
    role: "owner",
    createdAt: tenant.createdAt.getTime(),
  });

// The tenant the user owns. The starter has no memberships; a user and their
// workspace are one-to-one. Extend this the way botjualan does (tenant_members
// with a partial-unique index on user_id) when members are needed.
export const getUserTenantService = async (
  db: DatabaseContext,
  userId: number,
): Promise<{ tenant: TenantRow } | null> => {
  const owned = await getTenantByOwnerIdRepository(db, userId);
  return owned ? { tenant: owned } : null;
};
