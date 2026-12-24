import { createFileRoute } from "@tanstack/react-router";
import BoutiqueNFC from "@/pages/BoutiqueNFC";
import { FREE_MODE } from "@/lib/freeMode";
import { PaymentsPaused } from "@/components/PaymentsPaused";
import { DashboardLayout } from "@/components/DashboardLayout";

export const Route = createFileRoute("/boutique/nfc")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, follow" }] }),
  component: () => (
    <DashboardLayout>
      {FREE_MODE ? <PaymentsPaused /> : <BoutiqueNFC />}
    </DashboardLayout>
  ),
});
