import { create } from "zustand";

import { DEFAULT_LANGUAGE } from "@/config/languages";
import { activateLocale, type Language } from "@/i18n";

type LanguageStore = {
  locale: Language;
  setLocale: (locale: Language) => void;
};

export const useLanguageStore = create<LanguageStore>((set) => ({
  locale: DEFAULT_LANGUAGE,
  setLocale: (locale) => {
    activateLocale(locale);
    set({ locale });
  },
}));

export function useLocale(): Language {
  return useLanguageStore((state) => state.locale);
}
