import { createFileRoute, redirect } from "@tanstack/react-router";
import { FREE_MODE } from "@/lib/freeMode";
import Checkout from "@/pages/Checkout";

export const Route = createFileRoute("/checkout")({
  // No payment while the product is free.
  beforeLoad: () => {
    if (FREE_MODE) throw redirect({ to: "/dashboard", replace: true });
  },
  component: Checkout,
});
