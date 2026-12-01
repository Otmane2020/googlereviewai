import { createFileRoute } from "@tanstack/react-router";
import BoutiqueNFC from "@/pages/BoutiqueNFC";
import { DashboardLayout } from "@/components/DashboardLayout";

export const Route = createFileRoute("/boutique/nfc")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, follow" }] }),
  component: () => (
    <DashboardLayout>
      <BoutiqueNFC />
    </DashboardLayout>
  ),
});
