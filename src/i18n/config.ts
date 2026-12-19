import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import fr from "./locales/fr.json";
import { getVisitorCountry } from "./visitor-country";

import { normalizeLanguage, resolveAutomaticLanguage, type AppLanguage } from "./language-preference";
export { normalizeLanguage, type AppLanguage } from "./language-preference";

const LANGUAGE_KEY = "app_language";
const EXPLICIT_LANGUAGE_KEY = "app_language_explicit";
const LEGACY_LANGUAGE_KEY = "i18nextLng";
const GEO_LANGUAGE_KEY = "app_language_geo";
const OAUTH_LANGUAGE_KEY = "oauth_language";

const PREFERENCE_EVENT = "reviewsai-language-preference";
let sessionExplicitLanguage: AppLanguage | null | undefined;

const browserLanguages = (): readonly string[] => {
  if (typeof window === "undefined" || typeof navigator === "undefined") return [];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
};

const notifyLanguagePreference = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PREFERENCE_EVENT));
};

export const subscribeLanguagePreference = (callback: () => void) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PREFERENCE_EVENT, callback);
  return () => window.removeEventListener(PREFERENCE_EVENT, callback);
};

export const getExplicitLanguage = (): AppLanguage | null => {
  if (sessionExplicitLanguage !== undefined) return sessionExplicitLanguage;
  try {
    const explicit = normalizeLanguage(localStorage.getItem(EXPLICIT_LANGUAGE_KEY));
    if (explicit) return explicit;

    // Migrate the legacy preference. It was the only persisted language choice.
    const hasCurrentKey = normalizeLanguage(localStorage.getItem(LANGUAGE_KEY));
    const legacy = normalizeLanguage(localStorage.getItem(LEGACY_LANGUAGE_KEY));
    if (!hasCurrentKey && legacy) {
      localStorage.setItem(LANGUAGE_KEY, legacy);
      localStorage.setItem(EXPLICIT_LANGUAGE_KEY, legacy);
      return legacy;
    }
  } catch {}
  return null;
};

export const getPreferredLocalLanguage = (): AppLanguage => {
  const explicit = getExplicitLanguage();
  if (explicit) return explicit;
  try {
    const cached = normalizeLanguage(localStorage.getItem(GEO_LANGUAGE_KEY));
    if (cached) return cached;
  } catch {}
  return resolveAutomaticLanguage(null, browserLanguages());
};

let countryCheckInFlight: Promise<AppLanguage> | null = null;

/** Resolve the automatic interface language from trusted country headers,
 * using the browser language when geolocation is unavailable. */
export const detectVisitorDefaultLanguage = (): Promise<AppLanguage> => {
  const explicit = getExplicitLanguage();
  if (explicit) return Promise.resolve(explicit);
  if (countryCheckInFlight) return countryCheckInFlight;
  countryCheckInFlight = (async () => {
    let country: string | null = null;
    try { country = await getVisitorCountry(); } catch {}
    // A deliberate selection made while geolocation is pending always wins.
    const latestExplicit = getExplicitLanguage();
    if (latestExplicit) return latestExplicit;
    const detected = resolveAutomaticLanguage(country, browserLanguages());
    try { localStorage.setItem(GEO_LANGUAGE_KEY, detected); } catch {}
    persistLanguage(detected);
    if (normalizeLanguage(i18n.resolvedLanguage || i18n.language) !== detected) {
      await i18n.changeLanguage(detected);
    }
    return detected;
  })();
  return countryCheckInFlight;
};

export const setAutomaticLanguage = async (): Promise<AppLanguage> => {
  sessionExplicitLanguage = null;
  try {
    localStorage.removeItem(EXPLICIT_LANGUAGE_KEY);
    // Keep a current key so an old i18next value cannot become explicit again.
    localStorage.setItem(LANGUAGE_KEY, getPreferredLocalLanguage());
    localStorage.removeItem(LEGACY_LANGUAGE_KEY);
  } catch {}
  countryCheckInFlight = null;
  notifyLanguagePreference();
  return detectVisitorDefaultLanguage();
};

export const persistLanguage = (language: AppLanguage, explicit = false) => {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
    localStorage.setItem(LEGACY_LANGUAGE_KEY, language);
    if (explicit) localStorage.setItem(EXPLICIT_LANGUAGE_KEY, language);
  } catch {}
  if (explicit && typeof window !== "undefined") {
    sessionExplicitLanguage = language;
    notifyLanguagePreference();
  }
  if (typeof document !== "undefined") document.documentElement.lang = language;
};

export const preserveLanguageForOAuth = () => {
  const language = normalizeLanguage(i18n.resolvedLanguage || i18n.language) || getPreferredLocalLanguage();
  persistLanguage(language);
  try { sessionStorage.setItem(OAUTH_LANGUAGE_KEY, language); } catch {}
  return language;
};

export const restoreLanguageAfterOAuth = async (): Promise<AppLanguage> => {
  // An automatic choice must still be resolved after returning from OAuth;
  // the previous page's temporary language must not overwrite it.
  const language = getExplicitLanguage() || await detectVisitorDefaultLanguage();
  persistLanguage(language);
  if (normalizeLanguage(i18n.resolvedLanguage || i18n.language) !== language) {
    await i18n.changeLanguage(language);
  }
  try { sessionStorage.removeItem(OAUTH_LANGUAGE_KEY); } catch {}
  return language;
};

const initialLng = getPreferredLocalLanguage();
persistLanguage(initialLng);

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    en: { translation: en },
  },
  lng: initialLng,
  fallbackLng: "en",
  supportedLngs: ["fr", "en"],
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

i18n.on("languageChanged", (value) => {
  const language = normalizeLanguage(value) || "en";
  persistLanguage(language);
});

if (typeof document !== "undefined") document.documentElement.lang = initialLng;

export const isLikelyFrench = () =>
  normalizeLanguage(i18n.resolvedLanguage || i18n.language) === "fr";

export default i18n;
