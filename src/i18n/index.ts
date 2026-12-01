import hi from "./locales/hi.json";
import en from "./locales/en.json";
import asLocale from "./locales/as.json";
import bn from "./locales/bn.json";
import brx from "./locales/brx.json";
import doi from "./locales/doi.json";
import gu from "./locales/gu.json";
import kn from "./locales/kn.json";
import ks from "./locales/ks.json";
import kok from "./locales/kok.json";
import mai from "./locales/mai.json";
import ml from "./locales/ml.json";
import mni from "./locales/mni.json";
import mr from "./locales/mr.json";
import ne from "./locales/ne.json";
import orLocale from "./locales/or.json";
import pa from "./locales/pa.json";
import sa from "./locales/sa.json";
import sat from "./locales/sat.json";
import sd from "./locales/sd.json";
import ta from "./locales/ta.json";
import te from "./locales/te.json";
import ur from "./locales/ur.json";

export type Dictionary = typeof hi;

export interface LanguageMeta {
  code: string;
  label: string;
  englishName: string;
  speechLang: string;
  scheduledIndian: boolean;
}

/**
 * All 22 Scheduled Languages of India (Eighth Schedule of the Constitution) + English.
 */
export const SUPPORTED_LANGUAGES: readonly LanguageMeta[] = [
  { code: "hi", label: "हिन्दी", englishName: "Hindi", speechLang: "hi-IN", scheduledIndian: true },
  { code: "en", label: "English", englishName: "English", speechLang: "en-IN", scheduledIndian: false },
  { code: "as", label: "অসমীয়া", englishName: "Assamese", speechLang: "as-IN", scheduledIndian: true },
  { code: "bn", label: "বাংলা", englishName: "Bengali", speechLang: "bn-IN", scheduledIndian: true },
  { code: "brx", label: "बड़ो", englishName: "Bodo", speechLang: "hi-IN", scheduledIndian: true },
  { code: "doi", label: "डोगरी", englishName: "Dogri", speechLang: "hi-IN", scheduledIndian: true },
  { code: "gu", label: "ગુજરાતી", englishName: "Gujarati", speechLang: "gu-IN", scheduledIndian: true },
  { code: "kn", label: "ಕನ್ನಡ", englishName: "Kannada", speechLang: "kn-IN", scheduledIndian: true },
  { code: "ks", label: "कॉशुर / کٲشُر", englishName: "Kashmiri", speechLang: "ur-IN", scheduledIndian: true },
  { code: "kok", label: "कोंकणी", englishName: "Konkani", speechLang: "mr-IN", scheduledIndian: true },
  { code: "mai", label: "मैथिली", englishName: "Maithili", speechLang: "hi-IN", scheduledIndian: true },
  { code: "ml", label: "മലയാളം", englishName: "Malayalam", speechLang: "ml-IN", scheduledIndian: true },
  { code: "mni", label: "মৈতৈলোন্", englishName: "Manipuri (Meitei)", speechLang: "bn-IN", scheduledIndian: true },
  { code: "mr", label: "मराठी", englishName: "Marathi", speechLang: "mr-IN", scheduledIndian: true },
  { code: "ne", label: "नेपाली", englishName: "Nepali", speechLang: "ne-NP", scheduledIndian: true },
  { code: "or", label: "ଓଡ଼ିଆ", englishName: "Odia", speechLang: "or-IN", scheduledIndian: true },
  { code: "pa", label: "ਪੰਜਾਬੀ", englishName: "Punjabi", speechLang: "pa-IN", scheduledIndian: true },
  { code: "sa", label: "संस्कृतम्", englishName: "Sanskrit", speechLang: "hi-IN", scheduledIndian: true },
  { code: "sat", label: "ᱥᱟᱱᱛᱟᱲᱤ", englishName: "Santali", speechLang: "hi-IN", scheduledIndian: true },
  { code: "sd", label: "सिन्धी / سنڌي", englishName: "Sindhi", speechLang: "hi-IN", scheduledIndian: true },
  { code: "ta", label: "தமிழ்", englishName: "Tamil", speechLang: "ta-IN", scheduledIndian: true },
  { code: "te", label: "తెలుగు", englishName: "Telugu", speechLang: "te-IN", scheduledIndian: true },
  { code: "ur", label: "اردو", englishName: "Urdu", speechLang: "ur-IN", scheduledIndian: true },
];

const LOCALES: Record<string, Dictionary> = {
  hi,
  en,
  as: asLocale,
  bn,
  brx,
  doi,
  gu,
  kn,
  ks,
  kok,
  mai,
  ml,
  mni,
  mr,
  ne,
  or: orLocale,
  pa,
  sa,
  sat,
  sd,
  ta,
  te,
  ur,
};

export function isSupportedLanguage(lang: string): boolean {
  return SUPPORTED_LANGUAGES.some((l) => l.code === lang);
}

export function getLanguageInfo(lang: string): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}

export function getDictionary(lang: string): Dictionary {
  return LOCALES[lang] ?? LOCALES.hi;
}

export function getSpeechLocale(lang: string): string {
  return getLanguageInfo(lang).speechLang;
}
