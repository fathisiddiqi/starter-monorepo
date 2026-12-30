import { I18nProvider } from "@lingui/react";
import { Stack } from "expo-router";
import { DefaultTheme, ThemeProvider } from "expo-router/react-navigation";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { DBProvider } from "@/db/query-client";
import { i18n } from "@/i18n";
import { restoreThemeAppearance } from "@/stores/theme-store";
import "@/global.css";

restoreThemeAppearance();
SplashScreen.preventAutoHideAsync().catch(() => undefined);

function AppNavigator() {
  return (
    <Stack screenOptions={{ animation: "default", headerShown: false }}>
      <Stack.Screen name="index" options={{ animation: "fade" }} />
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen
        name="note-form"
        options={{ animation: "simple_push", presentation: "modal" }}
      />
    </Stack>
  );
}

function AppContent() {
  const [background, card, text, primary, border] = useCSSVariable([
    "--color-background",
    "--color-card",
    "--color-foreground",
    "--color-primary",
    "--color-border",
  ]) as string[];
  const navigationTheme = {
    ...DefaultTheme,
    colors: { ...DefaultTheme.colors, background, card, text, primary, border },
  };

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme}>
          <DBProvider>
            <AppNavigator />
          </DBProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <I18nProvider i18n={i18n}>
      <AppContent />
    </I18nProvider>
  );
}
