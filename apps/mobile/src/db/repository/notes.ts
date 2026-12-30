import { desc, eq, like } from "drizzle-orm";

import type { StarterDB } from "@/db/database";
import { noteTable } from "@/db/schema/sqlite";

export const listNotesRepository = (db: StarterDB, search = "") =>
  db
    .select()
    .from(noteTable)
    .where(search ? like(noteTable.title, `%${search}%`) : undefined)
    .orderBy(desc(noteTable.updatedAt))
    .all();

export const findNoteByUuidRepository = (db: StarterDB, uuid: string) =>
  db.select().from(noteTable).where(eq(noteTable.uuid, uuid)).get();

export const insertNoteRepository = (
  db: StarterDB,
  values: typeof noteTable.$inferInsert,
) => db.insert(noteTable).values(values).returning().get();

export const updateNoteRepository = (
  db: StarterDB,
  uuid: string,
  values: Partial<typeof noteTable.$inferInsert>,
) =>
  db
    .update(noteTable)
    .set(values)
    .where(eq(noteTable.uuid, uuid))
    .returning()
    .get();

export const deleteNoteRepository = (db: StarterDB, uuid: string) =>
  db.delete(noteTable).where(eq(noteTable.uuid, uuid)).run();
