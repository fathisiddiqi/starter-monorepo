import type { DatabaseContext } from "@/types";
import * as repository from "../repository";
import {
  createNoteService,
  deleteNoteService,
  getNoteService,
  listNotesService,
  updateNoteService,
} from "../service";

vi.mock("../repository");

const TENANT_ID = 7;
const db = { name: "db" } as unknown as DatabaseContext;

const buildNote = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 5,
    uuid: "note-uuid",
    tenantId: TENANT_ID,
    title: "Catatan belanja",
    content: "Beli tepung dan gula",
    createdAt: new Date("2026-01-05T03:00:00Z"),
    updatedAt: new Date("2026-01-06T03:00:00Z"),
    deletedAt: null,
    ...overrides,
  }) as Awaited<ReturnType<typeof repository.createNoteRepository>>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(repository.getNoteByUuidRepository).mockResolvedValue(buildNote());
  vi.mocked(repository.createNoteRepository).mockImplementation(
    async (_db, data) => buildNote(data),
  );
  vi.mocked(repository.updateNoteRepository).mockImplementation(
    async (_db, _tenantId, id, data) => buildNote({ id, ...data }),
  );
});

describe("listNotesService", () => {
  it("lists the tenant's notes with the parsed query", async () => {
    vi.mocked(repository.listNotesRepository).mockResolvedValue([buildNote()]);

    const result = await listNotesService(db, TENANT_ID, {
      search: "belanja",
      limit: "10",
      offset: "0",
    });

    expect(repository.listNotesRepository).toHaveBeenCalledWith(db, TENANT_ID, {
      search: "belanja",
      limit: 10,
      offset: 0,
    });
    expect(result).toEqual({
      notes: [
        {
          id: "note-uuid",
          title: "Catatan belanja",
          content: "Beli tepung dan gula",
          createdAt: buildNote().createdAt.getTime(),
          updatedAt: buildNote().updatedAt.getTime(),
        },
      ],
    });
  });

  it("falls back to the default page without query params", async () => {
    vi.mocked(repository.listNotesRepository).mockResolvedValue([]);

    const result = await listNotesService(db, TENANT_ID, {});

    expect(repository.listNotesRepository).toHaveBeenCalledWith(db, TENANT_ID, {
      search: undefined,
      limit: 20,
      offset: 0,
    });
    expect(result).toEqual({ notes: [] });
  });
});

describe("getNoteService", () => {
  it("maps the uuid to id and dates to epoch milliseconds", async () => {
    const result = await getNoteService(db, TENANT_ID, "note-uuid");

    expect(repository.getNoteByUuidRepository).toHaveBeenCalledWith(
      db,
      TENANT_ID,
      "note-uuid",
    );
    expect(result).toMatchObject({ id: "note-uuid", title: "Catatan belanja" });
  });

  it("answers not found for a missing or foreign note", async () => {
    vi.mocked(repository.getNoteByUuidRepository).mockResolvedValue(undefined);

    await expect(getNoteService(db, TENANT_ID, "other")).rejects.toThrow(
      "Catatan tidak ditemukan",
    );
  });
});

describe("createNoteService", () => {
  it("creates the note for the tenant with a generated uuid", async () => {
    const result = await createNoteService(db, TENANT_ID, {
      title: "Catatan baru",
      content: undefined,
    });

    expect(repository.createNoteRepository).toHaveBeenCalledWith(db, {
      uuid: expect.any(String),
      tenantId: TENANT_ID,
      title: "Catatan baru",
      content: null,
    });
    expect(result).toMatchObject({ title: "Catatan baru" });
  });
});

describe("updateNoteService", () => {
  it("updates by the tenant-scoped numeric id", async () => {
    await updateNoteService(db, TENANT_ID, "note-uuid", {
      title: "Diubah",
      content: "Isi baru",
    });

    expect(repository.updateNoteRepository).toHaveBeenCalledWith(
      db,
      TENANT_ID,
      5,
      { title: "Diubah", content: "Isi baru" },
    );
  });

  it("keeps the stored content when the payload omits it", async () => {
    await updateNoteService(db, TENANT_ID, "note-uuid", {
      title: "Diubah",
      content: undefined,
    });

    expect(repository.updateNoteRepository).toHaveBeenCalledWith(
      db,
      TENANT_ID,
      5,
      { title: "Diubah", content: "Beli tepung dan gula" },
    );
  });

  it("answers not found before writing anything", async () => {
    vi.mocked(repository.getNoteByUuidRepository).mockResolvedValue(undefined);

    await expect(
      updateNoteService(db, TENANT_ID, "other", {
        title: "Diubah",
        content: null,
      }),
    ).rejects.toThrow("Catatan tidak ditemukan");
    expect(repository.updateNoteRepository).not.toHaveBeenCalled();
  });
});

describe("deleteNoteService", () => {
  it("soft deletes by the tenant-scoped numeric id", async () => {
    const result = await deleteNoteService(db, TENANT_ID, "note-uuid");

    expect(repository.deleteNoteRepository).toHaveBeenCalledWith(
      db,
      TENANT_ID,
      5,
    );
    expect(result).toMatchObject({ id: "note-uuid" });
  });
});
