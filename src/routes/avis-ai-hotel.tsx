import { createFileRoute } from "@tanstack/react-router";
import AvisAIHotel from "@/pages/AvisAIHotel";

const title = "Avis Google hôtel : réponses IA gratuites | Reviews AI";
const description = "Répondez gratuitement aux avis Google de votre hôtel avec l'IA : réponses multilingues 24h/24, ton professionnel, sans carte bancaire.";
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
