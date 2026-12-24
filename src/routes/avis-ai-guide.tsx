import { createFileRoute } from "@tanstack/react-router";
import AvisAIGuide from "@/pages/AvisAIGuide";

const title = "Répondre aux avis Google avec l'IA : guide gratuit | Reviews AI";
const description = "Guide gratuit pour répondre automatiquement aux avis Google avec l'IA. Testez Reviews AI gratuitement pour le moment, sans carte bancaire.";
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
