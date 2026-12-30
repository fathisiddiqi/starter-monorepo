import { mapUuidToId } from "@starter/schema";
import z from "zod";
import type { tenantTable } from "@/db/schema/shared";

export type TenantRow = typeof tenantTable.$inferSelect;

export const tenantResponseSchema = z.preprocess(
  mapUuidToId,
  z.object({
    id: z.string(),
    name: z.string(),
    role: z.enum(["owner"]),
    createdAt: z.number(),
  }),
);

export type TenantResponse = z.infer<typeof tenantResponseSchema>;
