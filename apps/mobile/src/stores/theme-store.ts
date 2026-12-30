import { Uniwind } from "uniwind";
import { create } from "zustand";

import type { AppTheme } from "@/schema";

export const useThemeStore = create<{
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
}>((set) => ({
  theme: "light",
  setTheme: (theme) => {
    Uniwind.setTheme(theme);
    set({ theme });
  },
}));

export const useIsCalm = () => useThemeStore((state) => state.theme === "calm");

/** Root-module reloads must preserve the selected theme, including Fast Refresh. */
export function restoreThemeAppearance() {
  Uniwind.setTheme(useThemeStore.getState().theme);
}
