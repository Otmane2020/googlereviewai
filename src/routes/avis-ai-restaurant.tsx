import { createFileRoute } from "@tanstack/react-router";
import AvisAIRestaurant from "@/pages/AvisAIRestaurant";

const title = "Avis Google restaurant : réponses IA gratuites | Reviews AI";
const description = "Répondez gratuitement aux avis Google de votre restaurant avec l'IA : réponses personnalisées, ton adapté, sans carte bancaire.";
const canonical = "https://reviewsai.store/avis-ai-restaurant";

export const Route = createFileRoute("/avis-ai-restaurant")({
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
  component: AvisAIRestaurant,
});
