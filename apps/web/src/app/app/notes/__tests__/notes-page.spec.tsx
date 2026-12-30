import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Note } from "@starter/schema";
import NotesPage from "../page";

const replace = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push }),
}));

vi.mock("@/queries/notes", () => ({
  useGetNotesQuery: vi.fn(),
  useSaveNoteMutation: vi.fn(),
  useDeleteNoteMutation: vi.fn(),
}));

// The real store persists to localStorage; specs swap it for a plain selector.
const authState = { accessToken: "token" as string | null };
vi.mock("@/store/auth", () => ({
  useAuthStore: (select: (state: typeof authState) => unknown) =>
    select(authState),
}));

import {
  useDeleteNoteMutation,
  useGetNotesQuery,
  useSaveNoteMutation,
} from "@/queries/notes";

const buildNote = (overrides: Partial<Note> = {}): Note => ({
  id: "note-1",
  title: "Belanja bahan",
  content: "Tepung dua kilo",
  createdAt: 1,
  updatedAt: 1,
  ...overrides,
});

const queryResult = (notes: Note[]) =>
  ({
    data: notes,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }) as unknown as ReturnType<typeof useGetNotesQuery>;

const mutationResult = () =>
  ({
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  }) as unknown as ReturnType<typeof useSaveNoteMutation>;

beforeEach(() => {
  vi.clearAllMocks();
  authState.accessToken = "token";
  vi.mocked(useGetNotesQuery).mockReturnValue(queryResult([buildNote()]));
  vi.mocked(useSaveNoteMutation).mockReturnValue(mutationResult());
  vi.mocked(useDeleteNoteMutation).mockReturnValue(
    mutationResult() as unknown as ReturnType<typeof useDeleteNoteMutation>,
  );
});

describe("NotesPage", () => {
  it("renders the notes from the query", () => {
    render(<NotesPage />);
    expect(
      screen.getByRole("heading", { name: "Catatan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Belanja bahan")).toBeInTheDocument();
  });

  it("filters the list by the search box", async () => {
    vi.mocked(useGetNotesQuery).mockReturnValue(
      queryResult([
        buildNote(),
        buildNote({ id: "note-2", title: "Rencana promo", content: null }),
      ]),
    );
    render(<NotesPage />);

    await userEvent.type(screen.getByLabelText("Cari catatan"), "promo");

    expect(screen.getByText("Rencana promo")).toBeInTheDocument();
    expect(screen.queryByText("Belanja bahan")).not.toBeInTheDocument();
  });

  it("sends the user to login without a session", () => {
    authState.accessToken = null;
    render(<NotesPage />);
    expect(replace).toHaveBeenCalledWith("/auth/login");
  });
});
