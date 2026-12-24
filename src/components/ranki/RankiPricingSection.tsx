import { useState } from "react";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { BrandSparkle } from "@/components/BrandSparkle";
import { useTranslation } from "react-i18next";
import { FREE_MODE } from "@/lib/freeMode";
import { FreePricing } from "@/components/ranki/FreePricing";

type Billing = "monthly" | "yearly";

type Plan = {
  name: string;
  tagline: string;
  monthly: { price: string; priceKey: string; perMonth: string };
  yearly: { price: string; priceKey: string; perMonth: string };
  features: string[];
  cta: string;
  highlight?: boolean;
};

const getPlans = (isFrench: boolean): Plan[] => [
  {
    name: "Starter",
    tagline: isFrench ? "Avis Google" : "Google reviews",
    monthly: { price: "$9.99", perMonth: isFrench ? "/mois" : "/month", priceKey: "ranki_starter_monthly_usd" },
    yearly: { price: "$95.90", perMonth: isFrench ? "/an" : "/year", priceKey: "ranki_starter_yearly_usd" },
    features: isFrench
      ? ["1 établissement Google My Business", "Réponses IA automatiques 24/7 aux avis Google", "50 crédits de réponses IA par mois", "Alertes email & push sur nouveaux avis", "Tableau de bord avis", "Accès API Google Business vérifié"]
      : ["1 Google Business Profile location", "24/7 automatic AI replies to Google reviews", "50 AI reply credits per month", "Email and push alerts for new reviews", "Review management dashboard", "Verified Google Business API access"],
    cta: isFrench ? "Essayer 7 jours" : "Try 7 days free",
  },
  {
    name: "Pro",
    tagline: isFrench ? "Avis + SEO & GEO automatiques" : "Automated reviews + SEO & GEO",
    monthly: { price: "$49", perMonth: isFrench ? "/mois" : "/month", priceKey: "ranki_pro_monthly_usd" },
    yearly: { price: "$470", perMonth: isFrench ? "/an" : "/year", priceKey: "ranki_pro_yearly_usd" },
    features: isFrench
      ? ["Jusqu'à 3 établissements", "Réponses IA illimitées aux avis Google", "Analyse du positionnement sur Google Maps", "Posts Google soumis à validation + FAQ GEO générées", "Notifications temps réel", "Support client"]
      : ["Up to 3 locations", "Unlimited AI replies to Google reviews", "Google Maps ranking analysis", "Google posts subject to approval + generated GEO FAQs", "Real-time notifications", "Customer support"],
    cta: isFrench ? "Essayer 7 jours" : "Try 7 days free",
    highlight: true,
  },
  {
    name: "Business",
    tagline: isFrench ? "Gestion multi-établissements" : "Multi-location management",
    monthly: { price: "$99", perMonth: isFrench ? "/mois" : "/month", priceKey: "ranki_business_monthly_usd" },
    yearly: { price: "$950.40", perMonth: isFrench ? "/an" : "/year", priceKey: "ranki_business_yearly_usd" },
    features: isFrench
      ? ["Jusqu'à 999 établissements (limite technique)", "Réponses IA illimitées + outils SEO et suivi Google Maps", "Création de posts et FAQ assistée par IA (publication soumise à Google)", "Fonctions de gestion multi-établissements", "Gestion centralisée des établissements", "Tableau de bord Analytics"]
      : ["Up to 999 locations (technical limit)", "Unlimited AI replies + SEO tools and Google Maps ranking", "AI-assisted posts and FAQs (Google publication subject to approval)", "Multi-location management tools", "Centralized location management", "Analytics dashboard"],
    cta: isFrench ? "Essayer 7 jours" : "Try 7 days free",
  },
];

const PaidPricingSection = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isFrench = i18n.language?.startsWith("fr");
  const plans = getPlans(isFrench);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [billing, setBilling] = useState<Billing>("monthly");

  const handleCta = async (plan: Plan) => {
    const priceKey = billing === "yearly" ? plan.yearly.priceKey : plan.monthly.priceKey;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      localStorage.setItem("pending_price_key", priceKey);
      navigate(`/auth?redirect=checkout&priceKey=${priceKey}`);
      return;
    }

    setLoadingKey(priceKey);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          priceKey,
          successUrl: `${window.location.origin}/dashboard?success=true`,
          cancelUrl: `${window.location.origin}/?canceled=true`,
        },
      });
      if (error) throw error;
      if (data?.url) window.location.href = data.url;
    } catch (e) {
      console.error("[RankiPricing] checkout error:", e);
      toast({
        title: isFrench ? "Erreur" : "Error",
        description: isFrench ? "Impossible de démarrer le paiement." : "Unable to start checkout.",
        variant: "destructive",
      });
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <section id="pricing" className="reviewai-flow py-14 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <h2 className="cm-h2">
            {isFrench ? "Des offres simples." : "Simple plans."} <span className="cm-grad-text">{isFrench ? "Un meilleur suivi de vos avis." : "Better customer conversations."}</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {isFrench ? "7 jours gratuits sur tous les forfaits pour le premier essai. Moyen de paiement requis, puis prélèvement automatique au tarif choisi, sauf résiliation avant la fin de l’essai." : "7 days free on every plan for your first trial. Payment method required, then automatic billing at the selected price unless you cancel before the trial ends."}
          </p>
        </div>

        {/* Billing toggle */}
        <div className="cm-seg mx-auto mb-8 max-w-[360px]" role="group" aria-label={isFrench ? "Facturation" : "Billing"}>
          <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
            {isFrench ? "Mensuel" : "Monthly"}
          </button>
          <button type="button" aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>
            {isFrench ? "Annuel" : "Yearly"} <span className="cm-pro">-20%</span>
          </button>
        </div>

        <div className="mx-auto grid max-w-5xl items-start gap-3 md:grid-cols-3 md:gap-5">
          {plans.map((p) => {
            const tier = billing === "yearly" ? p.yearly : p.monthly;
            const isLoading = loadingKey === tier.priceKey;
            return (
              <div
                key={p.name}
                className={`cm-card relative p-5 sm:p-6 ${p.highlight ? "reviewai-flow-plan-featured" : ""}`}
              >
                {p.highlight && (
                  <div className="cm-badge absolute right-4 top-4">
                    <BrandSparkle className="w-3 h-3" /> {isFrench ? "Le plus populaire" : "Most popular"}
                  </div>
                )}

                <h3 className="text-lg font-bold text-foreground">
                  {p.name}
                </h3>
                <p className={`text-sm ${p.highlight ? "text-foreground/75" : "text-muted-foreground"}`}>
                  {p.tagline}
                </p>

                <div className="mt-3 flex items-baseline gap-1">
                  <span className={`text-4xl font-extrabold ${"text-foreground"}`}>
                    {tier.price}
                  </span>
                  <span className={`text-sm ${p.highlight ? "text-foreground/80" : "text-muted-foreground"}`}>
                    {tier.perMonth}
                  </span>
                </div>

                <p className="mt-2 text-sm font-semibold text-primary">{isFrench ? "0 $ aujourd’hui avec l’essai éligible" : "$0 today with an eligible trial"}</p>
                {billing === "yearly" && (
                  <div className={`mt-1 text-xs ${p.highlight ? "text-foreground/75" : "text-muted-foreground"}`}>
                    {isFrench ? "Soit" : "That’s"} {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(tier.price.replace(/[^0-9.,]/g, "").replace(",", ".")) / 12)}/{isFrench ? "mois" : "month"}
                  </div>
                )}

                <div className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium ${p.highlight ? "text-foreground/90" : "text-primary"}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {isFrench ? "Accès API Google vérifié" : "Verified Google API access"}
                </div>

                <ul className="mt-6 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                      <span className="text-foreground">{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  <Button
                    size="lg"
                    variant="default"
                    className="cm-btn"
                    onClick={() => handleCta(p)}
                    disabled={isLoading}
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : p.cta}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          {isFrench ? "Premier essai uniquement. Si vous avez déjà bénéficié de l’essai, paiement à la souscription. Résiliation dans les paramètres." : "First trial only. If you have already used it, payment is due at checkout. Cancel in Settings."}
        </p>
      </div>
    </section>
  );
};

export const RankiPricingSection = () => (FREE_MODE ? <FreePricing /> : <PaidPricingSection />);
