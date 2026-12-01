import { createFileRoute } from "@tanstack/react-router";
import Hotels from "@/pages/Hotels";

const title = "Logiciel d'avis Google pour hôtels — Réponses IA multilingues | Reviews AI";
const description = "Reviews AI répond automatiquement aux avis de votre hôtel en 12 langues, 24h/24. Améliorez votre note Google et votre ranking Booking.";
const canonical = "https://reviewsai.store/hotels";

export const Route = createFileRoute("/hotels")({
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
  component: Hotels,
});
