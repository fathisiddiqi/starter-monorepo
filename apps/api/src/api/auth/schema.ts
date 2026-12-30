import { mapUuidToId } from "@starter/schema";
import z from "zod";
import type { sessionTable, userTable } from "@/db/schema/shared";

export type UserRow = typeof userTable.$inferSelect;
export type SessionRow = typeof sessionTable.$inferSelect;

// Auth DTOs live here instead of @starter/schema because only the API and the
// clients' login forms use them. Move them to the shared package once a
// second consumer needs to derive from them.

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Email tidak valid"));

const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter")
  .max(72, "Kata sandi maksimal 72 karakter");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi")
    .max(120, "Nama maksimal 120 karakter"),
  // The workspace made for the account at register.
  tenantName: z
    .string()
    .trim()
    .min(1, "Nama workspace wajib diisi")
    .max(120, "Nama workspace maksimal 120 karakter"),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const userResponseSchema = z.preprocess(
  mapUuidToId,
  z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    createdAt: z.number(),
  }),
);

export const authResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.number(),
  user: userResponseSchema,
});

export type RegisterPayload = z.infer<typeof registerSchema>;
export type LoginPayload = z.infer<typeof loginSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
export type AuthResponse = z.infer<typeof authResponseSchema>;
