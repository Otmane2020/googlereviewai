import { createFileRoute } from "@tanstack/react-router";
import GmbAutopostingGuide from "@/pages/GmbAutopostingGuide";

const title = "Posts Google My Business automatiques gratuits | Reviews AI";
const description = "Publiez gratuitement des posts Google My Business avec l'IA : posts, Q&A et contenus SEO locaux. Gratuit pour le moment, sans carte bancaire.";
const canonical = "https://reviewsai.store/gmb-autoposting";

export const Route = createFileRoute("/gmb-autoposting")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:locale", content: "fr_FR" },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: GmbAutopostingGuide,
});
