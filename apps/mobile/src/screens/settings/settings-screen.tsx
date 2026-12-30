import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LANGUAGES } from "@/config/languages";
import { useI18n } from "@/hooks/use-i18n";
import { appThemeSchema, type AppTheme } from "@/schema";
import { useLanguageStore } from "@/stores/language-store";
import { useThemeStore } from "@/stores/theme-store";

const THEME_LABELS: Record<AppTheme, string> = {
  light: "Light",
  calm: "Calm",
};

function Choice({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className={
        active
          ? "min-h-11 items-center justify-center rounded-full bg-primary px-5"
          : "min-h-11 items-center justify-center rounded-full border border-border bg-card px-5"
      }
      onPress={onPress}
    >
      <Text
        className={
          active ? "font-semibold text-primary-foreground" : "text-foreground"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function SettingsScreen() {
  const { i18n } = useI18n();
  const insets = useSafeAreaInsets();
  const { theme, setTheme } = useThemeStore();
  const { locale, setLocale } = useLanguageStore();

  return (
    <ScrollView
      className="screen-surface"
      contentContainerClassName="gap-6 px-5"
      contentContainerStyle={{
        paddingBottom: insets.bottom + 32,
        paddingTop: Math.max(insets.top + 12, 24),
      }}
    >
      <Text className="text-3xl font-bold text-foreground">
        {i18n._("Settings")}
      </Text>

      <View className="card-surface gap-3">
        <Text className="text-sm font-medium text-foreground-secondary">
          {i18n._("Theme")}
        </Text>
        <View className="flex-row gap-2">
          {appThemeSchema.options.map((option) => (
            <Choice
              key={option}
              label={i18n._(THEME_LABELS[option])}
              active={theme === option}
              onPress={() => setTheme(option)}
            />
          ))}
        </View>
      </View>

      <View className="card-surface gap-3">
        <Text className="text-sm font-medium text-foreground-secondary">
          {i18n._("Language")}
        </Text>
        <View className="flex-row gap-2">
          {LANGUAGES.map((language) => (
            <Choice
              key={language.code}
              label={`${language.flag} ${language.nativeName}`}
              active={locale === language.code}
              onPress={() => setLocale(language.code)}
            />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
