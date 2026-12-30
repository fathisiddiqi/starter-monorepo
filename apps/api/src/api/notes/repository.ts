import { and, desc, eq, ilike, isNull, type SQL } from "drizzle-orm";
import { noteTable } from "@/db/schema/shared";
import type { DatabaseContext } from "@/types";

type NoteWriteData = Pick<
  typeof noteTable.$inferInsert,
  "uuid" | "tenantId" | "title" | "content"
>;

type NoteUpdateData = Pick<typeof noteTable.$inferInsert, "title" | "content">;

const isLiveNoteOf = (tenantId: number) =>
  and(eq(noteTable.tenantId, tenantId), isNull(noteTable.deletedAt));

export const listNotesRepository = async (
  db: DatabaseContext,
  tenantId: number,
  { search, limit, offset }: { search?: string; limit: number; offset: number },
) => {
  const conditions: (SQL | undefined)[] = [isLiveNoteOf(tenantId)];
  if (search) {
    conditions.push(ilike(noteTable.title, `%${search}%`));
  }

  return db
    .select()
    .from(noteTable)
    .where(and(...conditions))
    .orderBy(desc(noteTable.updatedAt), desc(noteTable.id))
    .limit(limit)
    .offset(offset);
};

export const getNoteByUuidRepository = async (
  db: DatabaseContext,
  tenantId: number,
  uuid: string,
) => {
  return db.query.noteTable.findFirst({
    where: and(isLiveNoteOf(tenantId), eq(noteTable.uuid, uuid)),
  });
};

export const createNoteRepository = async (
  db: DatabaseContext,
  data: NoteWriteData,
) => {
  const [note] = await db.insert(noteTable).values(data).returning();
  return note;
};

export const updateNoteRepository = async (
  db: DatabaseContext,
  tenantId: number,
  id: number,
  data: NoteUpdateData,
) => {
  const [note] = await db
    .update(noteTable)
    .set(data)
    .where(and(isLiveNoteOf(tenantId), eq(noteTable.id, id)))
    .returning();
  return note;
};

export const deleteNoteRepository = async (
  db: DatabaseContext,
  tenantId: number,
  id: number,
) => {
  await db
    .update(noteTable)
    .set({ deletedAt: new Date() })
    .where(and(isLiveNoteOf(tenantId), eq(noteTable.id, id)));
};
