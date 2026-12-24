import { useTranslation } from "react-i18next";
import { ShoppingBag } from "lucide-react";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";

/** Shown instead of a physical-product checkout while payments are paused. */
export const PaymentsPaused = () => {
  const { i18n } = useTranslation();
  const fr = i18n.language?.startsWith("fr");
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <ShoppingBag className="h-10 w-10 text-primary" />
      <h1 className="text-2xl font-bold text-foreground">{fr ? "Bientôt disponible" : "Coming soon"}</h1>
      <p className="text-sm text-muted-foreground">
        {fr ? "La boutique n'accepte pas encore de commandes. L'application Reviews AI, elle, est gratuite pour le moment."
          : "The shop is not taking orders yet. The Reviews AI app itself is free for now."}
      </p>
      <Button asChild><Link to="/dashboard">{fr ? "Aller au tableau de bord" : "Go to dashboard"}</Link></Button>
    </div>
  );
};
