import z from "zod";
import { hasNoNullCharacter, mapUuidToId, optionalText } from "./common";

// The example module. A note is the smallest entity that shows every layer:
// shared schema, table, repository, service, route, web, and mobile.
export const NOTE_TITLE_MAX = 120;
export const NOTE_CONTENT_MAX = 5000;

export const saveNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul catatan wajib diisi")
    .max(NOTE_TITLE_MAX, `Judul catatan maksimal ${NOTE_TITLE_MAX} karakter`)
    .refine(hasNoNullCharacter, "Judul catatan tidak valid"),
  content: optionalText(
    NOTE_CONTENT_MAX,
    `Isi catatan maksimal ${NOTE_CONTENT_MAX} karakter`,
  ),
});

export const noteResponseSchema = z.preprocess(
  mapUuidToId,
  z.object({
    id: z.string(),
    title: z.string(),
    content: z.string().nullable(),
    createdAt: z.number(),
    updatedAt: z.number(),
  }),
);

export const notesResponseSchema = z.object({
  notes: z.array(noteResponseSchema),
});

export type SaveNoteInput = z.input<typeof saveNoteSchema>;
export type SaveNotePayload = z.infer<typeof saveNoteSchema>;
export type Note = z.infer<typeof noteResponseSchema>;
