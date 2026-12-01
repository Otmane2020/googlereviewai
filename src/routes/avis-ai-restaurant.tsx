import { createFileRoute } from "@tanstack/react-router";
import AvisAIRestaurant from "@/pages/AvisAIRestaurant";

const title = "Avis Google IA pour restaurants – Réponses automatiques | Reviews AI";
const description = "Automatisez la gestion des avis Google de votre restaurant avec l'IA. Réponses personnalisées en moins de 2h, ton adapté à l'hôtellerie-restauration.";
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
