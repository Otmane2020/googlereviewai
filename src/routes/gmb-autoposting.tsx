import { createFileRoute } from "@tanstack/react-router";
import GmbAutopostingGuide from "@/pages/GmbAutopostingGuide";

const title = "Autoposting Google My Business avec IA - Améliorer son SEO Local | Reviews AI";
const description = "Publications automatiques sur GMB, Q&A GEO pour ChatGPT, articles SEO locaux. L'IA au service de votre visibilité.";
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
