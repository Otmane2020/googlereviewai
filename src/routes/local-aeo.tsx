import { createFileRoute } from "@tanstack/react-router";
import LocalAEO from "@/pages/LocalAEO";

// Legacy URL kept for existing links/bookmarks; canonicalizes to /local-geo
// so the two identical pages don't compete against each other in search.
const canonical = "https://reviewsai.store/local-geo";

export const Route = createFileRoute("/local-aeo")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, follow" }],
    links: [{ rel: "canonical", href: canonical }],
  }),
  component: LocalAEO,
});
