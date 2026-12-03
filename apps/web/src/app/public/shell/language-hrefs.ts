import { computed, type Signal } from "@angular/core";
import { languagePath, type SiteLanguage } from "@app/shared/site-language";
import { translationsBy } from "@gmcan/contracts/locale";

import { injectCurrentUrl } from "./current-url";

export function injectLanguageHrefs(): Signal<Record<SiteLanguage, string>> {
  const url = injectCurrentUrl();

  return computed(() => translationsBy((language) => languagePath(url(), language)));
}
