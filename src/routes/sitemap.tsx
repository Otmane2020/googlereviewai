import { createFileRoute } from "@tanstack/react-router";
import Sitemap from "@/pages/Sitemap";

const title = "Sitemap | Reviews AI";
const description = "Browse the public pages, local SEO guides and Google review resources available on Reviews AI.";
const canonical = "https://reviewsai.store/sitemap";

export const Route = createFileRoute("/sitemap")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
    ],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: Sitemap,
});
