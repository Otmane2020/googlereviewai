import { ArrowRight, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";

/** Single free offer displayed while FREE_MODE is on. */
export const FreePricing = () => {
  const { i18n } = useTranslation();
  const fr = i18n.language?.startsWith("fr");
  const features = fr
    ? ["Réponses IA à vos avis Google, 24/7", "Plusieurs établissements", "Posts Google et FAQ créés par l'IA (diffusion soumise à Google)", "Analyse du positionnement sur Google Maps", "Alertes email et push sur les nouveaux avis", "Tableau de bord Analytics"]
    : ["AI replies to your Google reviews, 24/7", "Multiple locations", "AI-created Google posts and FAQs (Google approval applies)", "Google Maps ranking analysis", "Email and push alerts for new reviews", "Analytics dashboard"];
  return (
    <section id="pricing" className="reviewai-flow py-14 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <h2 className="cm-h2">
            {fr ? "Tout est gratuit" : "Everything is free"} <span className="cm-grad-text">{fr ? "pour le moment." : "for now."}</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {fr ? "Toutes les fonctionnalités, sans carte bancaire et sans paiement." : "Every feature, with no credit card and no payment."}
          </p>
        </div>
        <div className="mx-auto grid max-w-md">
          <div className="cm-card relative p-6 sm:p-8 reviewai-flow-plan-featured">
            <h3 className="text-lg font-bold text-foreground">{fr ? "Accès complet" : "Full access"}</h3>
            <p className="text-sm text-foreground/75">{fr ? "Gratuit pour le moment" : "Free for now"}</p>
            <div className="mt-3 text-4xl font-extrabold text-foreground">{fr ? "0 €" : "$0"}</div>
            <ul className="mt-6 space-y-2.5">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                  <span className="text-foreground">{feature}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <Button asChild size="lg" className="cm-btn">
                <Link to="/auth">{fr ? "Commencer gratuitement" : "Start for free"} <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">{fr ? "Sans carte bancaire" : "No credit card required"}</p>
          </div>
        </div>
      </div>
    </section>
  );
};
