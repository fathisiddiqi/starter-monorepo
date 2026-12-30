import { successResponseSchema } from "@starter/schema";
import { describeRoute, resolver, validator } from "hono-openapi";
import type { z } from "zod";
import { appFactory } from "@/lib/app-factory";
import { requireSession, requireUser } from "@/lib/context";
import { successResponse } from "@/lib/response";
import { validationHook } from "@/lib/validator";
import { authMiddleware } from "../middleware";
import {
  authResponseSchema,
  loginSchema,
  registerSchema,
  userResponseSchema,
} from "./schema";
import {
  loginService,
  logoutService,
  registerService,
  toUserResponse,
} from "./service";

export const authAPI = appFactory.createApp();

const describe = (description: string, schema: z.ZodTypeAny) =>
  describeRoute({
    tags: ["Auth"],
    description,
    responses: {
      200: {
        description,
        content: {
          "application/json": {
            schema: resolver(successResponseSchema(schema)),
          },
        },
      },
    },
  });

authAPI.post(
  "/register",
  describe("Daftar akun baru beserta workspace-nya", authResponseSchema),
  validator("json", registerSchema, validationHook),
  async (c) =>
    successResponse(
      c,
      await registerService(
        c.var.db,
        c.req.valid("json"),
        c.req.header("User-Agent") ?? null,
      ),
    ),
);

authAPI.post(
  "/login",
  describe("Masuk dengan email dan kata sandi", authResponseSchema),
  validator("json", loginSchema, validationHook),
  async (c) =>
    successResponse(
      c,
      await loginService(
        c.var.db,
        c.req.valid("json"),
        c.req.header("User-Agent") ?? null,
      ),
    ),
);

authAPI.get(
  "/me",
  describe("Akun yang sedang masuk", userResponseSchema),
  authMiddleware,
  async (c) => successResponse(c, toUserResponse(requireUser(c))),
);

authAPI.post(
  "/logout",
  describe("Keluar dan cabut sesi ini", userResponseSchema),
  authMiddleware,
  async (c) => {
    await logoutService(c.var.db, requireSession(c));
    return successResponse(c, toUserResponse(requireUser(c)));
  },
);
