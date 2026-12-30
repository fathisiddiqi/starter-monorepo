import { i18n } from "@lingui/core";

import { DEFAULT_LANGUAGE } from "@/config/languages";
import type { Language } from "@/schema/settings";

import { messages as en } from "./locales/en/messages";
import { messages as id } from "./locales/id/messages";

export { i18n };

const CATALOGS: Record<Language, Record<string, string>> = {
  en,
  id,
};

export type { Language } from "@/schema/settings";

export function activateLocale(locale: Language) {
  i18n.loadAndActivate({
    locale,
    messages: CATALOGS[locale],
  });
}

// Activate the device-aware default immediately so the first render has content.
activateLocale(DEFAULT_LANGUAGE);
