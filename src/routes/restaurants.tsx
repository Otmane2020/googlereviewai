import { createFileRoute } from "@tanstack/react-router";
import Restaurants from "@/pages/Restaurants";

const title = "Logiciel d'avis Google gratuit pour restaurants | Reviews AI";
const description = "Logiciel gratuit pour le moment : Reviews AI répond aux avis Google de votre restaurant avec un ton chaleureux, 24h/24. Sans carte bancaire.";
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
