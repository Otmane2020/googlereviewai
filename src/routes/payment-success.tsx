import { createFileRoute, redirect } from "@tanstack/react-router";
import { FREE_MODE } from "@/lib/freeMode";
import PaymentSuccess from "@/pages/PaymentSuccess";

export const Route = createFileRoute("/payment-success")({
  // No payment while the product is free.
  beforeLoad: () => {
    if (FREE_MODE) throw redirect({ to: "/dashboard", replace: true });
  },
  component: PaymentSuccess,
});
