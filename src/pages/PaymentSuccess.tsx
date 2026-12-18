import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isActivePaidPlan } from "@/lib/planEntitlements";

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { user } = useAuth();
  const [status, setStatus] = useState<"processing" | "success" | "pending">("processing");
  const [retryKey, setRetryKey] = useState(0);
  const isOnboardingPayment = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("source") === "onboarding";
  const [planName, setPlanName] = useState<string | null>(null);
  const [trialEnd, setTrialEnd] = useState<string | null>(null);

  useEffect(() => {
    clearCart();
    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 12; // ~24s total

    const poll = async () => {
      if (cancelled || !user) return;
      attempts++;
      try {
        // Trigger verify-subscription (best effort) to sync from Stripe immediately
        await supabase.functions.invoke("verify-subscription").catch(() => null);
      } catch (_) { /* ignore */ }

      const { data: profile } = await supabase
        .from("profiles")
        .select("plan_name, subscription_status, credits, current_period_end, trial_end")
        .eq("id", user.id)
        .maybeSingle();

      const active = isActivePaidPlan(profile);
      if (active && profile) {
        // The subscription is server-confirmed; ONLY now finish onboarding.
        if (isOnboardingPayment) {
          const { error: updateError } = await supabase.from("profiles")
            .update({ onboarding_completed: true }).eq("id", user.id);
          if (updateError) console.warn("[PaymentSuccess] Could not update onboarding flag", updateError.message);
        }
        if (!cancelled) {
          setPlanName(profile.plan_name);
          setTrialEnd(profile.subscription_status === "trialing" ? profile.trial_end : null);
          setStatus("success");
        }
        return;
      }

      if (attempts >= maxAttempts) {
        // A successful Stripe redirect does not by itself prove an active plan.
        // Preserve the previous behavior of other checkout flows (e.g. shop orders).
        if (!cancelled) setStatus(isOnboardingPayment ? "pending" : "success");
        return;
      }
      setTimeout(poll, 2000);
    };

    // Kick off polling immediately
    poll();

    return () => {
      cancelled = true;
    };
  }, [clearCart, user, retryKey, isOnboardingPayment]);

  return (
    <div className="reviewai-flow reviewai-flow-page min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center bg-card rounded-3xl p-8 shadow-lg border">
        {status === "processing" ? (
          <>
            <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-6" />
            <h1 className="text-2xl font-bold mb-2">Activation en cours…</h1>
            <p className="text-muted-foreground">
              Nous activons votre abonnement, cela ne prend que quelques secondes.
            </p>
          </>
        ) : status === "pending" ? (
          <>
            <h1 className="text-2xl font-bold mb-2">Vérification en attente</h1>
            <p className="text-muted-foreground mb-6">
              Nous n'avons pas encore pu confirmer votre abonnement auprès de Stripe.
              Si le paiement a été effectué, ne recommencez pas le paiement : réessayez la vérification.
            </p>
            <Button onClick={() => { setStatus("processing"); setRetryKey(k => k + 1); }} className="reviewai-flow-cta w-full h-12">
              Vérifier à nouveau
            </Button>
            <Button variant="ghost" onClick={() => navigate("/onboarding?step=plan")} className="w-full mt-2">
              Retour au choix du forfait
            </Button>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold mb-2">{trialEnd ? "Essai gratuit activé !" : "Abonnement confirmé !"}</h1>
            <p className="text-muted-foreground mb-6">
              {trialEnd
                ? `Votre forfait ${planName || ""} est gratuit jusqu’au ${new Date(trialEnd).toLocaleString("fr-FR")}. Le prélèvement automatique démarre ensuite, sauf résiliation avant cette date.`
                : planName ? `Votre plan ${planName} est actif.` : "Votre abonnement sera activé d'ici quelques instants."}
            </p>
            <Button onClick={() => navigate("/dashboard")} className="reviewai-flow-cta w-full h-12">
              Aller au tableau de bord
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentSuccess;
