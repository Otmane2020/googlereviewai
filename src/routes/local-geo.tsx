import { createFileRoute } from "@tanstack/react-router";
import LocalAEO from "@/pages/LocalAEO";

const title = "Local GEO gratuit : visible dans ChatGPT & Gemini | Reviews AI";
const description = "Améliorez gratuitement votre visibilité locale dans ChatGPT et Gemini : Q&A GEO générées par l'IA. Gratuit pour le moment, sans carte bancaire.";
const canonical = "https://reviewsai.store/local-geo";

// GEO marketing URL; legacy /local-aeo remains available for existing links.
export const Route = createFileRoute("/local-geo")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:locale", content: "fr_FR" },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: LocalAEO,
});
