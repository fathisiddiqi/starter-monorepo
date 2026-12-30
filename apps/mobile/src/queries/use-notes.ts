import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useDB } from "@/db/query-client";
import { queryKeys } from "@/db/query-keys";
import { useScreenFocused } from "@/lib/use-screen-focused";
import {
  createNote,
  getNote,
  listNotes,
  removeNote,
  updateNote,
} from "@/services/notes";
import type { CreateNoteInput, UpdateNoteInput } from "@/schema";

function useInvalidateNotes() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.notes.all });
}

export function useNoteList(search = "") {
  const db = useDB();
  const focused = useScreenFocused();
  return useQuery({
    subscribed: focused,
    queryKey: queryKeys.notes.list(search),
    queryFn: () => listNotes(db, search),
  });
}

export function useNote(id: string) {
  const db = useDB();
  const focused = useScreenFocused();
  return useQuery({
    subscribed: focused,
    queryKey: queryKeys.notes.detail(id),
    queryFn: () => getNote(db, id),
    enabled: Boolean(id),
  });
}

export function useCreateNote() {
  const db = useDB();
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: (input: CreateNoteInput) => createNote(db, input),
    onSuccess: invalidate,
  });
}

export function useUpdateNote() {
  const db = useDB();
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: (input: UpdateNoteInput) => updateNote(db, input),
    onSuccess: invalidate,
  });
}

export function useRemoveNote() {
  const db = useDB();
  const invalidate = useInvalidateNotes();
  return useMutation({
    mutationFn: (id: string) => removeNote(db, id),
    onSuccess: invalidate,
  });
}
