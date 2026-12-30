import type { Note } from "@starter/schema";
import { describe, expect, it } from "vitest";
import { createNoteListData, filterNoteListData } from "../note-list-data";

const buildNote = (overrides: Partial<Note> = {}): Note => ({
  id: "note-1",
  title: "Belanja bahan",
  content: "Tepung dua kilo\nGula satu kilo",
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});

describe("createNoteListData", () => {
  it("sorts notes newest first and takes the first line as the preview", () => {
    const rows = createNoteListData([
      buildNote({ id: "lama", updatedAt: 1 }),
      buildNote({ id: "baru", updatedAt: 2, content: null }),
    ]);

    expect(rows.map((row) => row.id)).toEqual(["baru", "lama"]);
    expect(rows[1]?.preview).toBe("Tepung dua kilo");
    expect(rows[0]?.preview).toBe("");
  });
});

describe("filterNoteListData", () => {
  const rows = createNoteListData([
    buildNote({ id: "a", title: "Belanja bahan" }),
    buildNote({
      id: "b",
      title: "Rencana promo",
      content: "Diskon akhir bulan",
    }),
  ]);

  it("matches the title and the preview, ignoring case", () => {
    expect(filterNoteListData(rows, "BELANJA").map((r) => r.id)).toEqual(["a"]);
    expect(filterNoteListData(rows, "diskon").map((r) => r.id)).toEqual(["b"]);
  });

  it("returns every row for a blank search", () => {
    expect(filterNoteListData(rows, "  ")).toHaveLength(2);
  });
});
