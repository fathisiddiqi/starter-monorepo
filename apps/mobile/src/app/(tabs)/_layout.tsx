import { Tabs } from "expo-router";
import { useCSSVariable } from "uniwind";

import { Icon } from "@/components/styled";
import { useI18n } from "@/hooks/use-i18n";

export default function BottomTabsLayout() {
  const { i18n } = useI18n();
  const [active, inactive, background, border] = useCSSVariable([
    "--color-primary",
    "--color-muted",
    "--color-card",
    "--color-border",
  ]) as string[];

  return (
    <Tabs
      initialRouteName="notes"
      screenOptions={{
        animation: "none",
        headerShown: false,
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: { backgroundColor: background, borderTopColor: border },
      }}
    >
      <Tabs.Screen
        name="notes"
        options={{
          title: i18n._("Notes"),
          tabBarIcon: ({ color, size }) => (
            <Icon name="document-text-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: i18n._("Settings"),
          tabBarIcon: ({ color, size }) => (
            <Icon name="settings-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
