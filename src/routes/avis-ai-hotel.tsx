import { createFileRoute } from "@tanstack/react-router";
import AvisAIHotel from "@/pages/AvisAIHotel";

const title = "Avis Google Hôtel IA - Réponses Automatiques Multilingues | Reviews AI";
const description = "Automatisez la gestion des avis Google de votre hôtel avec l'IA. Réponses multilingues 24h/24, ton hôtelier professionnel.";
const canonical = "https://reviewsai.store/avis-ai-hotel";

export const Route = createFileRoute("/avis-ai-hotel")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "fr_FR" },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: AvisAIHotel,
});
