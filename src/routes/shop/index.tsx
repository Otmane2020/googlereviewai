import { createFileRoute } from "@tanstack/react-router";
import Shop from "@/pages/Shop";
import { FREE_MODE } from "@/lib/freeMode";
import { PaymentsPaused } from "@/components/PaymentsPaused";

export const Route = createFileRoute("/shop/")({
  component: FREE_MODE ? PaymentsPaused : Shop,
});
