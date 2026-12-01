import { createFileRoute } from "@tanstack/react-router";
import PrivacyPolicy from "@/pages/PrivacyPolicy";

const title = "Politique de confidentialité | Reviews AI";
const description = "Comment Reviews AI collecte, utilise et protège les données de votre compte et de votre fiche Google Business Profile.";
const canonical = "https://reviewsai.store/privacy";

export const Route = createFileRoute("/privacy")({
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
  component: PrivacyPolicy,
});
