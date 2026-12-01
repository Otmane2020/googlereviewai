import { createFileRoute } from "@tanstack/react-router";
import Restaurants from "@/pages/Restaurants";

const title = "Logiciel d'avis Google pour restaurants — Réponses IA | Reviews AI";
const description = "Reviews AI automatise les réponses aux avis Google de votre restaurant. Ton hospitalier, réponses en moins de 2h, plus d'avis positifs.";
const canonical = "https://reviewsai.store/restaurants";

export const Route = createFileRoute("/restaurants")({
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
  component: Restaurants,
});
