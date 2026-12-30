"use client";

import type { Note, SaveNotePayload } from "@starter/schema";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { NoteFormDialog } from "@/components/notes/note-form-dialog";
import { NoteListView } from "@/components/notes/note-list-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createNoteListData,
  filterNoteListData,
} from "@/features/notes/note-list-data";
import {
  useDeleteNoteMutation,
  useGetNotesQuery,
  useSaveNoteMutation,
} from "@/queries/notes";
import { useAuthStore } from "@/store/auth";

export default function NotesPage() {
  const router = useRouter();
  const accessToken = useAuthStore((state) => state.accessToken);

  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

  const notesQuery = useGetNotesQuery();
  const saveMutation = useSaveNoteMutation();
  const deleteMutation = useDeleteNoteMutation();

  // The page needs a session; without one it goes back to login.
  useEffect(() => {
    if (!accessToken) {
      router.replace("/auth/login");
    }
  }, [accessToken, router]);

  const notes = notesQuery.data ?? [];
  const rows = useMemo(
    () => filterNoteListData(createNoteListData(notes), search),
    [notes, search],
  );

  const openCreate = () => {
    setEditingNote(null);
    setIsFormOpen(true);
  };

  const openEdit = (noteId: string) => {
    const note = notes.find((item) => item.id === noteId) ?? null;
    setEditingNote(note);
    setIsFormOpen(!!note);
  };

  const submit = async (data: SaveNotePayload) => {
    try {
      await saveMutation.mutateAsync({ id: editingNote?.id ?? null, data });
      toast.success(
        editingNote ? "Catatan berhasil diperbarui" : "Catatan berhasil dibuat",
      );
      setIsFormOpen(false);
    } catch {
      // The query client already shows the reason as a toast.
    }
  };

  const remove = async (noteId: string) => {
    try {
      await deleteMutation.mutateAsync(noteId);
      toast.success("Catatan dihapus");
    } catch {
      // The query client already shows the reason as a toast.
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-4 px-4 py-6 lg:py-10">
      <PageHeader
        title="Catatan"
        description="Semua catatanmu di satu tempat."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" />
            Catatan baru
          </Button>
        }
      />
      <Input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Cari catatan"
        aria-label="Cari catatan"
      />
      <NoteListView
        rows={rows}
        isLoading={notesQuery.isLoading}
        isError={notesQuery.isError}
        onRetry={() => notesQuery.refetch()}
        onEdit={openEdit}
        onDelete={remove}
        onCreate={openCreate}
      />
      <NoteFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        note={editingNote}
        isSaving={saveMutation.isPending}
        onSubmit={submit}
      />
    </main>
  );
}
