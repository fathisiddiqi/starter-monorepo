import type { Note } from "@starter/schema";

// Pure data shaping for the notes screen. No React, no fetching, so it can be
// unit tested without rendering.

export interface NoteListRow {
  id: string;
  title: string;
  // The first line of the content, for the list.
  preview: string;
  updatedAt: number;
}

const toPreview = (content: string | null) => {
  if (!content) return "";
  const [firstLine] = content.split("\n");
  return (firstLine ?? "").trim();
};

// Rows for the list, newest first.
export function createNoteListData(notes: Note[]): NoteListRow[] {
  return [...notes]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((note) => ({
      id: note.id,
      title: note.title,
      preview: toPreview(note.content),
      updatedAt: note.updatedAt,
    }));
}

export function filterNoteListData(
  rows: NoteListRow[],
  search: string,
): NoteListRow[] {
  const needle = search.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter(
    (row) =>
      row.title.toLowerCase().includes(needle) ||
      row.preview.toLowerCase().includes(needle),
  );
}
