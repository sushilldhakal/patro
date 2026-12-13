import { normalizeLang, type Lang } from "@/i18n/locale";
import { isBrowser } from "@/lib/browser";

export function syncDocumentLang(lang: string): Lang {
  const code = normalizeLang(lang);
  if (isBrowser) {
    document.documentElement.lang = code;
  }
  return code;
}
