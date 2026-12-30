import React from "react";
import { vi } from "vitest";

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

(globalThis as typeof globalThis & { __DEV__: boolean }).__DEV__ = false;

vi.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children?: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock("react-native-svg", () => ({
  default: "Svg",
  Circle: "Circle",
  Defs: "Defs",
  LinearGradient: "LinearGradient",
  Path: "Path",
  Rect: "Rect",
  Stop: "Stop",
  SvgXml: "SvgXml",
}));

vi.mock("react-native-reanimated", () => ({
  default: {
    View: "View",
  },
  useReducedMotion: () => false,
  useAnimatedStyle: (styleFactory: () => unknown) => styleFactory(),
  useDerivedValue: (valueFactory: () => unknown) => ({ value: valueFactory() }),
  useSharedValue: (value: unknown) => {
    const shared = {
      value,
      get: () => shared.value,
      set: (next: unknown) => {
        shared.value = next;
      },
    };
    return shared;
  },
  cancelAnimation: vi.fn(),
  Easing: { bezier: () => (value: number) => value },
  withRepeat: (value: unknown) => value,
  withSpring: (value: unknown) => value,
  withTiming: (value: unknown) => value,
}));

vi.mock("react-native-gesture-handler", () => ({
  GestureHandlerRootView: ({ children }: { children?: React.ReactNode }) =>
    children,
}));

vi.mock("@expo/vector-icons/Ionicons", () => ({
  default: "Ionicons",
}));

vi.mock("@/lib/use-screen-focused", () => ({
  useScreenFocused: () => true,
}));

vi.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "en" }],
}));

vi.mock("expo-constants", () => ({
  default: {
    expoConfig: {
      version: "1.0.0",
    },
  },
}));

// Uniwind needs the Metro build transform; vitest runs in node without it.
// Mock the runtime APIs so components using className / withUniwind render inertly.
vi.mock("uniwind", () => ({
  Uniwind: { setTheme: vi.fn() },
  withUniwind: (component: unknown) => component,
  useCSSVariable: (variables: string | string[]) =>
    Array.isArray(variables) ? variables.map(() => "#000000") : "#000000",
  useResolveClassNames: () => ({}),
  useUniwind: () => ({ theme: "light", hasAdaptiveThemes: true }),
  ScopedTheme: ({ children }: { children?: React.ReactNode }) => children,
}));
