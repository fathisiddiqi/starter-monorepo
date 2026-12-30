import z from "zod";

export const paginationSchema = z
  .object({
    offset: z.number(),
    limit: z.number(),
    total: z.number().optional(),
  })
  .optional()
  .nullable();

export const successResponseSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    data: data,
    pagination: paginationSchema,
  });

export const errorResponseSchema = z.object({
  err: z.string(),
  message: z.string(),
  items: z.object({}).optional().nullable(),
});

// The longest text a list can be searched by.
export const LIST_SEARCH_MAX = 100;

export const listQuerySchema = z.object({
  search: z.string().trim().max(LIST_SEARCH_MAX).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export const moneySchema = z
  .number("Nominal harus berupa angka")
  .min(0, "Nominal tidak boleh negatif");

export const mapUuidToId = (data: unknown) => {
  if (data && typeof data === "object" && "uuid" in data) {
    return { ...data, id: (data as { uuid: string }).uuid };
  }
  return data;
};

// Postgres cannot store this character in a text column.
export const hasNoNullCharacter = (text: string) => !text.includes("\u0000");

// Blank text is stored as "not set", so a cleared field reads as empty.
export const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .nullable()
    .optional()
    .transform((value) => (value === undefined ? undefined : value || null));
