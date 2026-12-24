import { createFileRoute } from "@tanstack/react-router";
import ShopCheckout from "@/pages/ShopCheckout";
import { FREE_MODE } from "@/lib/freeMode";
import { PaymentsPaused } from "@/components/PaymentsPaused";

export const Route = createFileRoute("/shop/checkout")({
  component: FREE_MODE ? PaymentsPaused : ShopCheckout,
});
