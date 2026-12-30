import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/styled";
import { useI18n } from "@/hooks/use-i18n";
import {
  useCreateNote,
  useNote,
  useRemoveNote,
  useUpdateNote,
} from "@/queries";

export function NoteFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: note } = useNote(id ?? "");

  // Keyed by the note so the form state re-seeds when another note loads,
  // without a setState-in-effect.
  if (id && !note) return null;
  return (
    <NoteForm
      key={note?.id ?? "new"}
      id={id}
      initialTitle={note?.title ?? ""}
      initialContent={note?.content ?? ""}
    />
  );
}

function NoteForm({
  id,
  initialTitle,
  initialContent,
}: {
  id?: string;
  initialTitle: string;
  initialContent: string;
}) {
  const router = useRouter();
  const { i18n } = useI18n();
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);

  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const removeNote = useRemoveNote();
  const isPending =
    createNote.isPending || updateNote.isPending || removeNote.isPending;

  const save = async () => {
    if (!title.trim() || isPending) return;
    if (id) {
      await updateNote.mutateAsync({ id, title, content });
    } else {
      await createNote.mutateAsync({ title, content });
    }
    router.back();
  };

  const remove = async () => {
    if (!id || isPending) return;
    await removeNote.mutateAsync(id);
    router.back();
  };

  return (
    <ScrollView
      className="screen-surface"
      contentContainerClassName="gap-4 px-5"
      contentContainerStyle={{
        paddingBottom: insets.bottom + 32,
        paddingTop: Math.max(insets.top + 12, 24),
      }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n._("Back")}
          className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card"
          onPress={() => router.back()}
        >
          <Icon className="text-foreground" name="chevron-back" size={20} />
        </Pressable>
        <Text className="text-2xl font-bold text-foreground">
          {id ? i18n._("Edit note") : i18n._("Add note")}
        </Text>
      </View>

      <View className="gap-2">
        <Text className="text-sm font-medium text-foreground-secondary">
          {i18n._("Title")}
        </Text>
        <TextInput
          className="input-surface"
          value={title}
          onChangeText={setTitle}
          autoFocus={!id}
        />
      </View>

      <View className="gap-2">
        <Text className="text-sm font-medium text-foreground-secondary">
          {i18n._("Content")}
        </Text>
        <TextInput
          className="input-surface min-h-[140px] py-3"
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />
      </View>

      <Pressable
        accessibilityRole="button"
        className="button-primary active:opacity-80"
        disabled={isPending}
        onPress={() => void save()}
      >
        <Text className="font-semibold text-primary-foreground">
          {i18n._("Save")}
        </Text>
      </Pressable>

      {id ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-12 items-center justify-center rounded-full border border-danger bg-card active:opacity-80"
          disabled={isPending}
          onPress={() => void remove()}
        >
          <Text className="font-semibold text-danger">{i18n._("Delete")}</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
