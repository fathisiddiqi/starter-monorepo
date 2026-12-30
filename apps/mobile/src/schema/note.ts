import { NOTE_CONTENT_MAX, NOTE_TITLE_MAX } from "@starter/schema";
import { z } from "zod";

// Local-first domain schemas live here; the shared package contributes the
// limits so the device and the API agree on them.
export const noteSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1),
  content: z.string().nullable(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
});

export const createNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul catatan wajib diisi")
    .max(NOTE_TITLE_MAX, `Judul catatan maksimal ${NOTE_TITLE_MAX} karakter`),
  content: z
    .string()
    .trim()
    .max(
      NOTE_CONTENT_MAX,
      `Isi catatan maksimal ${NOTE_CONTENT_MAX} karakter`,
    )
    .optional(),
});

export const updateNoteSchema = createNoteSchema.extend({
  id: z.string().min(1),
});

export type Note = z.infer<typeof noteSchema>;
export type CreateNoteInput = z.input<typeof createNoteSchema>;
export type UpdateNoteInput = z.input<typeof updateNoteSchema>;
