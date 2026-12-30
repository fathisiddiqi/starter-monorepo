import { useRouter } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { Icon } from "@/components/styled";
import { useI18n } from "@/hooks/use-i18n";
import { useNoteList } from "@/queries";
import type { Note } from "@/schema";

function NoteCard({ note, onPress }: { note: Note; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      className="card-surface mb-3 active:opacity-80"
      onPress={onPress}
    >
      <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
        {note.title}
      </Text>
      {note.content ? (
        <Text className="mt-1 text-sm text-foreground-secondary" numberOfLines={2}>
          {note.content}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function NotesScreen() {
  const router = useRouter();
  const { i18n } = useI18n();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const { data: notes = [] } = useNoteList(search);
  const placeholderColor = useCSSVariable("--color-placeholder") as string;

  return (
    <View
      className="screen-surface px-5"
      style={{ paddingTop: Math.max(insets.top + 12, 24) }}
    >
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-3xl font-bold text-foreground">
          {i18n._("Notes")}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n._("Add note")}
          className="button-primary h-12 flex-row items-center gap-1"
          onPress={() => router.push("/note-form")}
        >
          <Icon className="text-primary-foreground" name="add" size={18} />
          <Text className="font-semibold text-primary-foreground">
            {i18n._("Add")}
          </Text>
        </Pressable>
      </View>

      <TextInput
        className="input-surface mb-4"
        placeholder={i18n._("Search notes")}
        placeholderTextColor={placeholderColor}
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={notes}
        keyExtractor={(note) => note.id}
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            onPress={() =>
              router.push({ pathname: "/note-form", params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          <View className="card-surface items-center py-10">
            <Text className="text-center text-foreground-secondary">
              {i18n._("No notes yet. Create your first one.")}
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
