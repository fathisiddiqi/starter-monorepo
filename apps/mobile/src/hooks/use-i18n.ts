import { useLingui } from "@lingui/react";

import { i18n as fallbackI18n } from "@/i18n";
import { useLocale } from "@/stores/language-store";

export function useI18n() {
  const locale = useLocale();
  const lingui = useLingui();
  // Lingui mutates the same instance on activation. Give memoized consumers
  // a new translator when the language changes, including already mounted tabs.
  const translate = lingui?._ ?? fallbackI18n.t.bind(fallbackI18n);
  return {
    ...lingui,
    i18n: { locale, _: translate },
    _: translate,
    locale,
  };
}
