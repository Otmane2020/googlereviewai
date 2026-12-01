import { createFileRoute } from "@tanstack/react-router";
import AvisAIGuide from "@/pages/AvisAIGuide";

const title = "Comment l'IA révolutionne la gestion des avis clients en 2026 | Reviews AI";
const description = "Découvrez comment utiliser l'IA pour répondre automatiquement aux avis Google. Guide complet sur l'automatisation des réponses aux avis clients avec Reviews AI.";
const canonical = "https://reviewsai.store/avis-ai-guide";

export const Route = createFileRoute("/avis-ai-guide")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:type", content: "article" },
      { property: "og:locale", content: "fr_FR" },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: AvisAIGuide,
});
