import { createFileRoute } from "@tanstack/react-router";
import LocalAEO from "@/pages/LocalAEO";

const title = "Local GEO – Apparaissez dans ChatGPT & Gemini | Reviews AI";
const description = "Optimisez votre visibilité locale dans ChatGPT, Gemini et les assistants IA. Générez automatiquement des Q&A GEO pour être recommandé par l'IA.";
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
