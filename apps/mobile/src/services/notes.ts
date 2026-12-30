import type { StarterDB } from "@/db/database";
import {
  deleteNoteRepository,
  findNoteByUuidRepository,
  insertNoteRepository,
  listNotesRepository,
  updateNoteRepository,
} from "@/db/repository";
import {
  createNoteSchema,
  noteSchema,
  updateNoteSchema,
  type CreateNoteInput,
  type Note,
  type UpdateNoteInput,
} from "@/schema";
import { randomUUID } from "@/utils/uuid";

import type { noteTable } from "@/db/schema/sqlite";

/** Collapses inner whitespace so "  My   note " and "My note" are one title. */
export function normalizeNoteTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ");
}

function mapNote(row: typeof noteTable.$inferSelect): Note {
  return noteSchema.parse({
    id: row.uuid,
    title: row.title,
    content: row.content,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export async function listNotes(db: StarterDB, search = ""): Promise<Note[]> {
  return listNotesRepository(db, search.trim()).map(mapNote);
}

export async function getNote(db: StarterDB, id: string): Promise<Note> {
  const row = findNoteByUuidRepository(db, id);
  if (!row) throw new Error("note_not_found");
  return mapNote(row);
}

export async function createNote(db: StarterDB, input: CreateNoteInput): Promise<Note> {
  const data = createNoteSchema.parse(input);
  const now = Date.now();
  const row = insertNoteRepository(db, {
    uuid: randomUUID(),
    title: normalizeNoteTitle(data.title),
    content: data.content || null,
    createdAt: now,
    updatedAt: now,
  });
  return mapNote(row);
}

export async function updateNote(db: StarterDB, input: UpdateNoteInput): Promise<Note> {
  const data = updateNoteSchema.parse(input);
  const existing = findNoteByUuidRepository(db, data.id);
  if (!existing) throw new Error("note_not_found");
  const row = updateNoteRepository(db, data.id, {
    title: normalizeNoteTitle(data.title),
    content: data.content || null,
    updatedAt: Date.now(),
  });
  if (!row) throw new Error("note_not_found");
  return mapNote(row);
}

export async function removeNote(db: StarterDB, id: string): Promise<void> {
  deleteNoteRepository(db, id);
}
