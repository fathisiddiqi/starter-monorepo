"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type Note,
  type SaveNoteInput,
  type SaveNotePayload,
  saveNoteSchema,
} from "@starter/schema";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface NoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The note being edited, or null to create one.
  note: Note | null;
  isSaving: boolean;
  onSubmit: (data: SaveNotePayload) => Promise<void>;
}

const emptyValues: SaveNoteInput = { title: "", content: "" };

export function NoteFormDialog({
  open,
  onOpenChange,
  note,
  isSaving,
  onSubmit,
}: NoteFormDialogProps) {
  const form = useForm<SaveNoteInput, unknown, SaveNotePayload>({
    resolver: zodResolver(saveNoteSchema),
    defaultValues: emptyValues,
  });

  // The dialog is reused for create and edit, so the form follows the note.
  useEffect(() => {
    if (open) {
      form.reset(
        note ? { title: note.title, content: note.content ?? "" } : emptyValues,
      );
    }
  }, [open, note, form]);

  const submit = async (data: SaveNotePayload) => {
    await onSubmit(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{note ? "Ubah catatan" : "Catatan baru"}</DialogTitle>
          <DialogDescription>
            {note
              ? "Perbarui judul atau isi catatan."
              : "Tulis apa saja yang perlu kamu ingat."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(submit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Judul</FormLabel>
                  <FormControl>
                    <Input placeholder="Judul catatan" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Isi</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Isi catatan (boleh kosong)"
                      rows={5}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" loading={isSaving}>
                Simpan
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
