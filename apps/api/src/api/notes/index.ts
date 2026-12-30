import {
  noteResponseSchema,
  notesResponseSchema,
  saveNoteSchema,
  successResponseSchema,
} from "@starter/schema";
import { describeRoute, resolver, validator } from "hono-openapi";
import type { z } from "zod";
import { appFactory } from "@/lib/app-factory";
import { requireParam, requireTenant } from "@/lib/context";
import { successResponse } from "@/lib/response";
import { validationHook } from "@/lib/validator";
import { authMiddleware, tenantMiddleware } from "../middleware";
import {
  createNoteService,
  deleteNoteService,
  getNoteService,
  listNotesService,
  updateNoteService,
} from "./service";

export const notesAPI = appFactory.createApp();

notesAPI.use("/*", authMiddleware, tenantMiddleware);

const describe = (description: string, schema: z.ZodTypeAny) =>
  describeRoute({
    tags: ["Notes"],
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

notesAPI.get(
  "/",
  describe("Daftar catatan workspace", notesResponseSchema),
  async (c) =>
    successResponse(
      c,
      await listNotesService(c.var.db, requireTenant(c).id, c.req.query()),
    ),
);

notesAPI.post(
  "/",
  describe("Tambah catatan", noteResponseSchema),
  validator("json", saveNoteSchema, validationHook),
  async (c) =>
    successResponse(
      c,
      await createNoteService(
        c.var.db,
        requireTenant(c).id,
        c.req.valid("json"),
      ),
    ),
);

notesAPI.get("/:id", describe("Satu catatan", noteResponseSchema), async (c) =>
  successResponse(
    c,
    await getNoteService(c.var.db, requireTenant(c).id, requireParam(c, "id")),
  ),
);

notesAPI.put(
  "/:id",
  describe("Ubah catatan", noteResponseSchema),
  validator("json", saveNoteSchema, validationHook),
  async (c) =>
    successResponse(
      c,
      await updateNoteService(
        c.var.db,
        requireTenant(c).id,
        requireParam(c, "id"),
        c.req.valid("json"),
      ),
    ),
);

notesAPI.delete(
  "/:id",
  describe("Hapus catatan", noteResponseSchema),
  async (c) =>
    successResponse(
      c,
      await deleteNoteService(
        c.var.db,
        requireTenant(c).id,
        requireParam(c, "id"),
      ),
    ),
);
