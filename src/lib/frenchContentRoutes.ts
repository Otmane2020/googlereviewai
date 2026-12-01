// Marketing pages whose body copy is written only in French, regardless of
// the visitor's detected/geo language. Their URL slugs are French, and
// Google indexes them as French pages — so the <html lang> must be "fr"
// from the very first server-rendered byte, not only after the async
// visitor-language detection resolves (which defaults to English).
const FRENCH_ONLY_PATH_PREFIXES = [
  "/avis-ai-restaurant",
  "/avis-ai-hotel",
  "/avis-ai-guide",
  "/reponse-avis-google-ia-gratuit",
  "/restaurants",
  "/hotels",
];

export const isFrenchOnlyPath = (pathname: string): boolean =>
  FRENCH_ONLY_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
