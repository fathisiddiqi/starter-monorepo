import {
  listQuerySchema,
  noteResponseSchema,
  notesResponseSchema,
  type SaveNotePayload,
} from "@starter/schema";
import { v4 as uuidv4 } from "uuid";
import { NotFoundError } from "@/lib/error";
import type { DatabaseContext } from "@/types";
import {
  createNoteRepository,
  deleteNoteRepository,
  getNoteByUuidRepository,
  listNotesRepository,
  updateNoteRepository,
} from "./repository";
import type { NoteRow } from "./schema";

const toNoteResponse = (note: NoteRow) =>
  noteResponseSchema.parse({
    id: note.uuid,
    title: note.title,
    content: note.content,
    createdAt: note.createdAt.getTime(),
    updatedAt: note.updatedAt.getTime(),
  });

const getNoteOrThrow = async (
  db: DatabaseContext,
  tenantId: number,
  noteId: string,
) => {
  const note = await getNoteByUuidRepository(db, tenantId, noteId);
  if (!note) {
    throw new NotFoundError("Catatan tidak ditemukan");
  }
  return note;
};

export const listNotesService = async (
  db: DatabaseContext,
  tenantId: number,
  query: Record<string, string | undefined>,
) => {
  const { search, limit, offset } = listQuerySchema.parse(query);
  const notes = await listNotesRepository(db, tenantId, {
    search,
    limit,
    offset,
  });

  return notesResponseSchema.parse({ notes: notes.map(toNoteResponse) });
};

export const getNoteService = async (
  db: DatabaseContext,
  tenantId: number,
  noteId: string,
) => {
  return toNoteResponse(await getNoteOrThrow(db, tenantId, noteId));
};

export const createNoteService = async (
  db: DatabaseContext,
  tenantId: number,
  payload: SaveNotePayload,
) => {
  const note = await createNoteRepository(db, {
    uuid: uuidv4(),
    tenantId,
    title: payload.title,
    content: payload.content ?? null,
  });

  return toNoteResponse(note);
};

export const updateNoteService = async (
  db: DatabaseContext,
  tenantId: number,
  noteId: string,
  payload: SaveNotePayload,
) => {
  const current = await getNoteOrThrow(db, tenantId, noteId);
  const note = await updateNoteRepository(db, tenantId, current.id, {
    title: payload.title,
    // An omitted content keeps the stored one; null clears it.
    content: payload.content === undefined ? current.content : payload.content,
  });

  return toNoteResponse(note);
};

export const deleteNoteService = async (
  db: DatabaseContext,
  tenantId: number,
  noteId: string,
) => {
  const note = await getNoteOrThrow(db, tenantId, noteId);
  await deleteNoteRepository(db, tenantId, note.id);

  return toNoteResponse(note);
};
