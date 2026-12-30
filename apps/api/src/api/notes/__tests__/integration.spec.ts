import { Hono } from "hono";
import { errorResponse } from "@/lib/response";
import { notesAPI } from "../index";
import * as service from "../service";

vi.mock("../service");
vi.mock("../../middleware", () => ({
  // The session check has its own specs.
  authMiddleware: async (_c: any, next: any) => next(),
  tenantMiddleware: async (c: any, next: any) => {
    c.set("tenant", { id: 7, uuid: "tenant-uuid" });
    await next();
  },
}));

const db = { name: "db" };
const note = { id: "note-uuid", title: "Catatan belanja", content: null };

const request = (method: string, path = "", body?: unknown) => {
  const app = new Hono<any>();
  app.use("*", async (c, next) => {
    c.set("db", db);
    c.set("logger", { error: vi.fn(), warn: vi.fn() });
    await next();
  });
  app.route("/api/v1/notes", notesAPI);
  app.onError((err, c) => errorResponse(c as any, err));
  return app.request(`https://api.starter.test/api/v1/notes${path}`, {
    method,
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
};

describe("note routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists the tenant's notes", async () => {
    const list = { notes: [] };
    vi.mocked(service.listNotesService).mockResolvedValue(list);

    const response = await request("GET", "?search=belanja");

    expect(await response.json()).toMatchObject({ data: list });
    expect(service.listNotesService).toHaveBeenCalledWith(db, 7, {
      search: "belanja",
    });
  });

  it("adds, changes and deletes for the session's tenant", async () => {
    vi.mocked(service.createNoteService).mockResolvedValue(note as any);
    vi.mocked(service.updateNoteService).mockResolvedValue(note as any);
    vi.mocked(service.deleteNoteService).mockResolvedValue(note as any);
    const body = { title: "  Catatan belanja ", content: null };
    const saved = { title: "Catatan belanja", content: null };

    const responses = [
      await request("POST", "", body),
      await request("PUT", "/note-uuid", body),
      await request("DELETE", "/note-uuid"),
    ];

    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ data: note });
    }
    expect(service.createNoteService).toHaveBeenCalledWith(db, 7, saved);
    expect(service.updateNoteService).toHaveBeenCalledWith(
      db,
      7,
      "note-uuid",
      saved,
    );
    expect(service.deleteNoteService).toHaveBeenCalledWith(db, 7, "note-uuid");
  });

  it("refuses a note without a title", async () => {
    const response = await request("POST", "", { title: " " });

    expect(response.status).toBe(400);
    expect(service.createNoteService).not.toHaveBeenCalled();
  });

  it("answers 404 for a note of another tenant", async () => {
    const { NotFoundError } = await import("@/lib/error");
    vi.mocked(service.getNoteService).mockRejectedValue(
      new NotFoundError("Catatan tidak ditemukan"),
    );

    const response = await request("GET", "/other-tenants-note");

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      err: "NotFoundError",
      message: "Catatan tidak ditemukan",
    });
  });
});
