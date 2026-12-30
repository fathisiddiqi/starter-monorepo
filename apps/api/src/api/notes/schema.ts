import type { noteTable } from "@/db/schema/shared";

export type NoteRow = typeof noteTable.$inferSelect;
