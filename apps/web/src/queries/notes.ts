import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notesService, type SaveNotePayload } from "@/services/notes";

export const noteKeys = {
  all: ["notes"] as const,
  list: () => [...noteKeys.all, "list"] as const,
  detail: (noteId: string) => [...noteKeys.all, "detail", noteId] as const,
};

export const useGetNotesQuery = () => {
  return useQuery({
    queryKey: noteKeys.list(),
    queryFn: notesService.getNotes,
    meta: { silentError: true },
  });
};

export const useGetNoteQuery = (noteId: string) => {
  return useQuery({
    queryKey: noteKeys.detail(noteId),
    queryFn: () => notesService.getNote(noteId),
    enabled: !!noteId,
  });
};

export const useSaveNoteMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string | null; data: SaveNotePayload }) =>
      id ? notesService.updateNote(id, data) : notesService.createNote(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noteKeys.all });
    },
  });
};

export const useDeleteNoteMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notesService.deleteNote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noteKeys.all });
    },
  });
};
