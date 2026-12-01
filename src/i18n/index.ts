import hi from "./locales/hi.json";
import en from "./locales/en.json";

export type Dictionary = typeof hi;

/**
 * Drop-in JSON locale registry.
 * Adding Punjabi (pa), Marathi (mr), Gujarati (gu), Tamil (ta), or Telugu (te)
 * only requires adding `<lang>.json` in `src/i18n/locales/` and registering it here.
 */
const LOCALES: Record<string, Dictionary> = {
  hi,
  en,
};

export const SUPPORTED_LANGUAGES = [
  { code: "hi", label: "हिन्दी", speechLang: "hi-IN" },
  { code: "en", label: "English", speechLang: "en-IN" },
] as const;

export function getDictionary(lang: string): Dictionary {
  return LOCALES[lang] ?? LOCALES.hi;
}

export function getSpeechLocale(lang: string): string {
  const found = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  return found?.speechLang ?? "hi-IN";
}
