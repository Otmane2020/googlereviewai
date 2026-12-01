import { createFileRoute } from "@tanstack/react-router";
import LandingQRGratuit from "@/pages/LandingQRGratuit";

const title = "Plaque NFC + QR Code Google offerte | Reviews AI";
const description = "Plaque premium NFC et QR code offerte à tous les abonnés Reviews AI pour collecter plus d'avis Google en quelques secondes.";
const canonical = "https://reviewsai.store/qr-gratuit";

export const Route = createFileRoute("/qr-gratuit")({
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
  component: LandingQRGratuit,
});
