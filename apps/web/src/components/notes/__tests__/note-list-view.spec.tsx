import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { NoteListRow } from "@/features/notes/note-list-data";
import { NoteListView } from "../note-list-view";

const buildRow = (overrides: Partial<NoteListRow> = {}): NoteListRow => ({
  id: "note-1",
  title: "Belanja bahan",
  preview: "Tepung dua kilo",
  updatedAt: new Date("2026-01-05T08:00:00Z").getTime(),
  ...overrides,
});

const defaultProps = {
  rows: [buildRow()],
  isLoading: false,
  isError: false,
  onRetry: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onCreate: vi.fn(),
};

describe("NoteListView", () => {
  it("shows skeletons while loading", () => {
    render(<NoteListView {...defaultProps} isLoading rows={[]} />);
    expect(screen.getByLabelText("Memuat catatan")).toBeInTheDocument();
  });

  it("shows the error state with a retry button", async () => {
    const onRetry = vi.fn();
    render(
      <NoteListView {...defaultProps} isError rows={[]} onRetry={onRetry} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("shows the empty state with a create action", async () => {
    const onCreate = vi.fn();
    render(<NoteListView {...defaultProps} rows={[]} onCreate={onCreate} />);
    expect(screen.getByText("Belum ada catatan")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Buat catatan" }));
    expect(onCreate).toHaveBeenCalled();
  });

  it("renders the rows and forwards edit and delete", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <NoteListView {...defaultProps} onEdit={onEdit} onDelete={onDelete} />,
    );

    expect(screen.getByText("Belanja bahan")).toBeInTheDocument();
    expect(screen.getByText("Tepung dua kilo")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Ubah Belanja bahan" }),
    );
    expect(onEdit).toHaveBeenCalledWith("note-1");

    await userEvent.click(
      screen.getByRole("button", { name: "Hapus Belanja bahan" }),
    );
    expect(onDelete).toHaveBeenCalledWith("note-1");
  });
});
