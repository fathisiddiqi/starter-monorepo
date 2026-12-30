import type { Note, SaveNoteInput, SaveNotePayload } from "@starter/schema";
import { api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";

export type { Note, SaveNoteInput, SaveNotePayload };

const PATH = "/api/v1/notes";

export const notesService = {
  getNotes: async (): Promise<Note[]> => {
    const response = await api.get<ApiResponse<{ notes: Note[] }>>(PATH);
    return response.data.data.notes;
  },
  getNote: async (id: string): Promise<Note> => {
    const response = await api.get<ApiResponse<Note>>(`${PATH}/${id}`);
    return response.data.data;
  },
  createNote: async (data: SaveNotePayload): Promise<Note> => {
    const response = await api.post<ApiResponse<Note>>(PATH, data);
    return response.data.data;
  },
  updateNote: async (id: string, data: SaveNotePayload): Promise<Note> => {
    const response = await api.put<ApiResponse<Note>>(`${PATH}/${id}`, data);
    return response.data.data;
  },
  deleteNote: async (id: string): Promise<void> => {
    await api.delete<ApiResponse<Note>>(`${PATH}/${id}`);
  },
};
