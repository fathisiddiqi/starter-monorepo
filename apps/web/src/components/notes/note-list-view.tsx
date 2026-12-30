"use client";

import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import type { NoteListRow } from "@/features/notes/note-list-data";

interface NoteListViewProps {
  rows: NoteListRow[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onEdit: (noteId: string) => void;
  onDelete: (noteId: string) => void;
  onCreate: () => void;
}

const formatUpdatedAt = (updatedAt: number) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(updatedAt));

export function NoteListView({
  rows,
  isLoading,
  isError,
  onRetry,
  onEdit,
  onDelete,
  onCreate,
}: NoteListViewProps) {
  if (isLoading) {
    return (
      <output className="flex flex-col gap-3" aria-label="Memuat catatan">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-20 w-full rounded-xl" />
        ))}
      </output>
    );
  }

  if (isError) {
    return <ErrorState onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="Belum ada catatan"
        description="Buat catatan pertamamu untuk mulai."
        action={<Button onClick={onCreate}>Buat catatan</Button>}
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {row.title}
            </p>
            {row.preview && (
              <p className="mt-1 truncate text-[13px] text-muted-foreground">
                {row.preview}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Diperbarui {formatUpdatedAt(row.updatedAt)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Ubah ${row.title}`}
              onClick={() => onEdit(row.id)}
            >
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Hapus ${row.title}`}
              onClick={() => onDelete(row.id)}
            >
              <Trash2 aria-hidden="true" className="text-destructive" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
