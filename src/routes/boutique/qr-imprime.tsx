import { createFileRoute } from "@tanstack/react-router";
import BoutiqueQRImprime from "@/pages/BoutiqueQRImprime";
import { DashboardLayout } from "@/components/DashboardLayout";

export const Route = createFileRoute("/boutique/qr-imprime")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, follow" }] }),
  component: () => (
    <DashboardLayout>
      <BoutiqueQRImprime />
    </DashboardLayout>
  ),
});
