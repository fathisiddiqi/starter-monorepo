import { describe, expect, it } from "vitest";

import { createNoteSchema } from "@/schema";
import { normalizeNoteTitle } from "@/services/notes";

describe("normalizeNoteTitle", () => {
  it("trims and collapses inner whitespace", () => {
    expect(normalizeNoteTitle("  Belanja   mingguan ")).toBe(
      "Belanja mingguan",
    );
  });

  it("keeps an already clean title unchanged", () => {
    expect(normalizeNoteTitle("Catatan rapat")).toBe("Catatan rapat");
  });
});

describe("createNoteSchema", () => {
  it("accepts a valid note and trims the title", () => {
    const parsed = createNoteSchema.parse({
      title: " Belanja ",
      content: "susu, telur",
    });
    expect(parsed.title).toBe("Belanja");
    expect(parsed.content).toBe("susu, telur");
  });

  it("rejects an empty title with the Indonesian message", () => {
    const result = createNoteSchema.safeParse({ title: "   " });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "Judul catatan wajib diisi",
      );
    }
  });
});
