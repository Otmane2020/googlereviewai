import { createFileRoute } from "@tanstack/react-router";
import McpDocs from "@/pages/McpDocs";

const title = "ReviewsAI for Claude & ChatGPT (MCP) | ReviewsAI";
const description = "Connect ReviewsAI to Claude or ChatGPT: read Google reviews, draft and publish AI replies, check Google Business stats and Maps ranking.";
const canonical = "https://reviewsai.store/mcp-docs";

export const Route = createFileRoute("/mcp-docs")({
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
  component: McpDocs,
});
