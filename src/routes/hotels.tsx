import { createFileRoute } from "@tanstack/react-router";
import Hotels from "@/pages/Hotels";

const title = "Logiciel d'avis Google gratuit pour hôtels | Reviews AI";
const description = "Logiciel gratuit pour le moment : Reviews AI répond aux avis Google de votre hôtel, dans la langue du client, 24h/24. Sans carte bancaire.";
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
