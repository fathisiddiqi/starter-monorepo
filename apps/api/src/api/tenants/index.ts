import { successResponseSchema } from "@starter/schema";
import { describeRoute, resolver } from "hono-openapi";
import { appFactory } from "@/lib/app-factory";
import { requireTenant } from "@/lib/context";
import { successResponse } from "@/lib/response";
import { authMiddleware, tenantMiddleware } from "../middleware";
import { tenantResponseSchema } from "./schema";
import { toTenantResponse } from "./service";

export const tenantsAPI = appFactory.createApp();

tenantsAPI.use("/*", authMiddleware, tenantMiddleware);

tenantsAPI.get(
  "/me",
  describeRoute({
    tags: ["Tenants"],
    description: "Workspace milik akun yang sedang masuk",
    responses: {
      200: {
        description: "Workspace milik akun yang sedang masuk",
        content: {
          "application/json": {
            schema: resolver(successResponseSchema(tenantResponseSchema)),
          },
        },
      },
    },
  }),
  async (c) => successResponse(c, toTenantResponse(requireTenant(c))),
);
