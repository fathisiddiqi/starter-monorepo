// expo-localization's getLocales() returns the device locale list.
// The module is resolved at bundle time by Metro.
import { getLocales } from "expo-localization";

import type { Language } from "@/schema/settings";

export const LANGUAGES: {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
}[] = [
  { code: "en", name: "English", nativeName: "English", flag: "🇬🇧" },
  {
    code: "id",
    name: "Indonesian",
    nativeName: "Bahasa Indonesia",
    flag: "🇮🇩",
  },
];

/** Detects the device's primary language, mapping to a supported code. */
export function detectDeviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  if (code === "id") return "id";
  return "en";
}

export const DEFAULT_LANGUAGE: Language = detectDeviceLanguage();
