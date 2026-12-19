export type AppLanguage = "fr" | "en";

export const normalizeLanguage = (value: string | null | undefined): AppLanguage | null => {
  if (!value) return null;
  const normalized = value.toLowerCase().split(/[-_]/)[0];
  return normalized === "fr" || normalized === "en" ? normalized : null;
};

/** Preserve the country-based default; use the browser's preferred supported
 * language when hosting geolocation is absent or unavailable. */
export const resolveAutomaticLanguage = (
  country: string | null | undefined,
  browserLanguages: readonly string[] = [],
): AppLanguage => {
  if (country?.toUpperCase() === "FR") return "fr";
  // XX and T1 are edge-provider codes for unknown country / Tor.
  if (country && /^[A-Z]{2}$/i.test(country) && country.toUpperCase() !== "XX") return "en";
  return browserLanguages.map(normalizeLanguage).find(Boolean) || "en";
};
