import { createFileRoute } from "@tanstack/react-router";
import TermsOfService from "@/pages/TermsOfService";

const title = "Conditions d'utilisation | Reviews AI";
const description = "Les conditions d'utilisation du service Reviews AI : service gratuit pour le moment, facturation, résiliation et responsabilités.";
const canonical = "https://reviewsai.store/terms";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: TermsOfService,
});
