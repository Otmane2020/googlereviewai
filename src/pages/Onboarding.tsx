import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/hooks/use-toast";
import { ArrowRight, MessageCircle, Crown, Loader2, Star, AlertTriangle, Building2 } from "lucide-react";
import { useGoogleOAuth } from "@/hooks/useGoogleOAuth";
import { BrandSparkle } from "@/components/BrandSparkle";
import { RankiLogo } from "@/components/StarlinkoLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SelectBusinessesDialog } from "@/components/SelectBusinessesDialog";
import { useTranslation } from "react-i18next";
import { normalizeLanguage } from "@/i18n/config";
import { isActivePaidPlan } from "@/lib/planEntitlements";
import { FREE_MODE, freeModeGrant } from "@/lib/freeMode";
import {
  shortReviewBrandName, resolveReviewSignature, detectReviewSignatureChoice,
  buildReviewSignatureChoice, type ReviewSignatureMode,
} from "../../supabase/functions/_shared/review-signature";

// One decision per screen: profile, reply tone, signature, then payment.
const STEPS = ["Welcome", "Choose location", "AI tone", "Signature", "Pick a plan"];
const PLAN_STEP = STEPS.length - 1;
// Free mode finishes on the signature step; the plan step is never shown.
const LAST_STEP = FREE_MODE ? PLAN_STEP - 1 : PLAN_STEP;

const PLANS = [
  {
    keyMonthly: "ranki_starter_monthly_usd",
    keyYearly: "ranki_starter_yearly_usd",
    name: "Starter",
    monthly: "$9.99",
    yearly: "$95.90",
    desc: "50 réponses IA par mois · 1 établissement",
  },
  {
    keyMonthly: "ranki_pro_monthly_usd",
    keyYearly: "ranki_pro_yearly_usd",
    name: "Pro",
    monthly: "$49",
    yearly: "$470",
    desc: "Réponses IA illimitées + SEO & GEO · 3 établissements",
    highlight: true,
  },
  {
    keyMonthly: "ranki_business_monthly_usd",
    keyYearly: "ranki_business_yearly_usd",
    name: "Business",
    monthly: "$99",
    yearly: "$950.40",
    desc: "Réponses IA illimitées · gestion multi-établissements",
  },
];

const TONES = [
  { value: "friendly", label: "Friendly", desc: "Warm, casual, personable" },
  { value: "professional", label: "Professional", desc: "Polished, formal, on-brand" },
  { value: "concise", label: "Concise", desc: "Short and to the point" },
];

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { initiateOAuth } = useGoogleOAuth();
  const { i18n } = useTranslation();
  const isFrench = normalizeLanguage(i18n.resolvedLanguage || i18n.language) === "fr";
  const stepPills = (isFrench ? ["Accueil", "Fiche", "Ton", "Signature", "Paiement"] : ["Start", "Profile", "Tone", "Signature", "Payment"]).slice(0, LAST_STEP + 1);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [locationSelectionOpen, setLocationSelectionOpen] = useState(false);
  const [discoveredLocations, setDiscoveredLocations] = useState<{name: string; google_place_id: string; address: string | null; phone: string | null; website: string | null; profile_image_url?: string | null}[]>([]);
  const [locationLimit, setLocationLimit] = useState(1);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasGoogle, setHasGoogle] = useState(false);
  const [businesses, setBusinesses] = useState<{ id: string; name: string }[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>("");
  const [tone, setTone] = useState("friendly");
  const [signatureMode, setSignatureMode] = useState<ReviewSignatureMode>("automatic");
  const [signatureName, setSignatureName] = useState("");
  const [customSignature, setCustomSignature] = useState("");
  const [planLoading, setPlanLoading] = useState<string | null>(null);
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [preSignupPreview, setPreSignupPreview] = useState<{name: string; address: string; rating: number | null; reviews: number | null} | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("reviewsai_pre_signup_business");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === "string" && parsed.name.trim()) {
        setPreSignupPreview({
          name: parsed.name.trim(),
          address: typeof parsed.address === "string" ? parsed.address : "",
          rating: typeof parsed.rating === "number" ? parsed.rating : null,
          reviews: typeof parsed.reviews === "number" ? parsed.reviews : null,
        });
      }
    } catch {
      sessionStorage.removeItem("reviewsai_pre_signup_business");
    }
  }, []);


  const loadBusinesses = async () => {
    if (!user) return;
    const { data, error } = await supabase.from("businesses")
      .select("id,name").eq("user_id", user.id).eq("is_active", true)
      .order("name");
    if (error) throw new Error(error.message);
    const saved = localStorage.getItem("googlereviewai.com_selected_business_" + user.id);
    const active = data || [];
    setBusinesses(active);
    setSelectedBusinessId(prev => active.find(b => b.id === prev)?.id
      || active.find(b => b.id === saved)?.id || active[0]?.id || "");
  };

  const discoverGoogleLocations = async () => {
    if (!user) return;
    setDiscovering(true);
    setSyncError(null);
    setNeedsReconnect(false);
    try {
      // The initial Google sign-in requests business.manage AND offline access.
      // Reuse the saved provider refresh token instead of forcing another OAuth.
      const { data, error } = await supabase.functions.invoke("sync-google-businesses", { body: {} });
      if (error) {
        let message = error.message;
        try {
          const details = await error.context?.clone?.().json?.();
          message = details?.message || details?.error || message;
        } catch {}
        throw new Error(message);
      }
      if (!data?.success) {
        setNeedsReconnect(Boolean(data?.requires_reconnect));
        throw new Error(data?.message || data?.error || "Google Business sync failed");
      }
      if (data.requires_selection && data.google_businesses?.length) {
        // Google has returned real locations: it IS connected. A pending
        // location selection is not a connection failure.
        setHasGoogle(true);
        setSyncError(null);
        setNeedsReconnect(false);
        // The current Edge Function can lag behind the frontend deployment.
        // Fall back to previously imported official Google cover photos without
        // requiring another Google OAuth flow or leaking photos across users.
        const { data: savedPhotos } = await supabase.from("businesses")
          .select("google_place_id,profile_image_url").eq("user_id", user.id);
        const photoByLocation = new Map(
          (savedPhotos || []).filter(b => b.google_place_id && b.profile_image_url)
            .map(b => [b.google_place_id, b.profile_image_url]),
        );
        setDiscoveredLocations(data.google_businesses.map((business: typeof discoveredLocations[number]) => ({
          ...business,
          profile_image_url: business.profile_image_url
            || photoByLocation.get(business.google_place_id) || null,
        })));
        setLocationLimit(data.max_businesses || 1);
        if (step === 1) setLocationSelectionOpen(true);
        return;
      }
      setHasGoogle(true);
      setSyncError(null);
      setNeedsReconnect(false);
      await loadBusinesses();
      if (data.businesses?.length === 0) {
        setSyncError(isFrench
          ? "Google n'a trouvé aucune fiche accessible. Vérifiez le compte propriétaire de votre fiche dans Google Business Profile. Votre compte Reviews AI reste conservé."
          : "Google found no accessible locations. Check the Google account that manages your Business Profile. Your Reviews AI account is kept.");
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Google sync failed";
      setSyncError(message);
      // A temporary Google API error must NEVER delete a legitimate user account.
      console.warn("[Onboarding] Google discovery error:", message);
    } finally {
      setDiscovering(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    let active = true;
    (async () => {
      const [{ data: profile }, { data: biz }, { data: aiSettings }] = await Promise.all([
        supabase.from("profiles").select("google_refresh_token,full_name,onboarding_completed,free_plan_selected_at,plan_name,subscription_status,current_period_end,trial_end,credits")
          .eq("id", user.id).maybeSingle(),
        supabase.from("businesses").select("id,name,is_active").eq("user_id", user.id),
        supabase.from("ai_settings").select("user_id,signature,tone,include_signature").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      const managed = (biz || []).filter(b => b.is_active);
      // A checkout attempt is NOT a completed onboarding. Legacy accounts may
      // have onboarding_completed=true from an abandoned Stripe checkout.
      const paid = isActivePaidPlan(profile) || (!FREE_MODE && !profile?.plan_name && Number(profile?.credits ?? 0) > 0);
      if (paid && managed.length > 0) {
        navigate("/dashboard", { replace: true });
        return;
      }

      // Rehydrate the last valid wizard step after refresh or a cancelled payment.
      // Prefer an explicit last-step request for the Stripe cancellation return.
      const savedStep = Number(localStorage.getItem("reviewsai_onboarding_step_" + user.id) || "0");
      const returningFromCheckout = new URLSearchParams(window.location.search).get("step") === "plan";
      if (managed.length > 0) {
        if (returningFromCheckout || savedStep >= PLAN_STEP) {
          setStep(LAST_STEP);
        } else {
          // The profile is already chosen: continue with the reply tone, then the signature.
          setStep(Math.max(2, Math.min(savedStep, PLAN_STEP - 1)));
        }
      } else if (savedStep >= 1) {
        setStep(1);
      }
      let authorized = Boolean(profile?.google_refresh_token);
      if (!authorized) {
        // The initial sign-in may carry the provider refresh token even when
        // /auth has not yet persisted it. Save it before offering another OAuth.
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.id === user.id && session.provider_refresh_token) {
          const { error: tokenError } = await supabase.from("profiles").update({
            google_refresh_token: session.provider_refresh_token,
            google_access_token: null,
            google_token_expires_at: null,
          }).eq("id", user.id);
          authorized = !tokenError;
        }
      }
      if (!active) return;
      setHasGoogle(authorized);
      // Restore explicit signature choices while migrating old onboarding
      // defaults that mistakenly signed with the account owner's personal name.
      const storedChoice = detectReviewSignatureChoice(
        aiSettings?.signature, aiSettings?.include_signature, profile?.full_name,
      );
      setSignatureMode(storedChoice.mode);
      setSignatureName(storedChoice.name);
      setCustomSignature(storedChoice.custom);
      if (aiSettings?.tone) setTone(aiSettings.tone);
      setBusinesses(managed);
      const remembered = localStorage.getItem("googlereviewai.com_selected_business_" + user.id);
      setSelectedBusinessId(managed.find(b => b.id === remembered)?.id || managed[0]?.id || "");
      if (!managed.length && authorized) {
        if (FREE_MODE && !isActivePaidPlan(profile)) {
          // Lift the one-location limit before Google locations are selected.
          const { onboarding_completed: _done, ...access } = freeModeGrant(profile?.credits);
          const { error: accessError } = await supabase.from("profiles").update(access).eq("id", user.id);
          if (accessError) console.warn("[Onboarding] Free access not saved yet:", accessError.message);
        }
        await discoverGoogleLocations();
      }
      if (!managed.length && !authorized) {
        setNeedsReconnect(true);
        setSyncError(isFrench
          ? "L'autorisation Google Business n'a pas été enregistrée lors de la connexion. Renouvelez-la uniquement si nécessaire."
          : "Google Business authorization was not saved during sign-in. Renew permission only if needed.");
      }
    })();
    return () => { active = false; };
  }, [user?.id, navigate]);

  useEffect(() => {
    if (step === 1 && discoveredLocations.length > 0 && businesses.length === 0) {
      setLocationSelectionOpen(true);
    }
  }, [step, discoveredLocations.length, businesses.length]);

  const saveStep = (nextStep: number) => {
    setStep(nextStep);
    if (user) localStorage.setItem("reviewsai_onboarding_step_" + user.id, String(nextStep));
  };
  const next = () => saveStep(Math.min(step + 1, LAST_STEP));
  const back = () => saveStep(Math.max(step - 1, 0));

  const handleConnectGoogle = async () => {
    setLoading(true);
    try {
      sessionStorage.setItem("google_oauth_return_to", "/onboarding");
      await initiateOAuth();
    } catch (e) {
      toast({
        title: isFrench ? "Erreur" : "Error",
        description: isFrench ? "Impossible de renouveler l'accès Google Business." : "Could not renew Google Business access.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleContinueLocation = () => {
    if (!user || !selectedBusinessId) return;
    localStorage.setItem("googlereviewai.com_selected_business_" + user.id, selectedBusinessId);
    sessionStorage.removeItem("reviewsai_pre_signup_business");
    setPreSignupPreview(null);
    next();
  };

  const handleSaveAI = async () => {
    if (!user || loading) return;
    let savedSignature: { signature: string; include_signature: boolean };
    try {
      savedSignature = buildReviewSignatureChoice(
        { mode: signatureMode, name: signatureName, custom: customSignature },
        isFrench ? "fr" : "en",
      );
    } catch {
      toast({
        title: isFrench ? "Signature incomplète" : "Incomplete signature",
        description: isFrench ? "Renseignez le nom ou le texte de signature choisi." : "Enter your selected signature name or text.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase
        .from("ai_settings")
        .upsert({
          user_id: user.id,
          tone,
          signature: savedSignature.signature,
          include_signature: savedSignature.include_signature,
          enabled: true,
        } as any, { onConflict: "user_id" });
      if (error) throw error;
      if (!FREE_MODE) {
        next();
        return;
      }
      const { data: profile, error: profileError } = await supabase.from("profiles")
        .select("credits").eq("id", user.id).single();
      if (profileError) throw profileError;
      const { error: accessError } = await supabase.from("profiles")
        .update(freeModeGrant(profile.credits)).eq("id", user.id);
      if (accessError) throw accessError;
      localStorage.removeItem("reviewsai_onboarding_step_" + user.id);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast({
        title: isFrench ? "Erreur" : "Error",
        description: error instanceof Error ? error.message : (isFrench ? "Impossible d'enregistrer les préférences" : "Unable to save your preferences"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChoosePlan = async (priceKey: string) => {
    if (!user || !priceKey) return;
    setPlanLoading(priceKey);
    try {
      // Never complete onboarding until Stripe confirms an active subscription.
      localStorage.setItem("reviewsai_onboarding_step_" + user.id, String(PLAN_STEP));
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          priceKey,
          successUrl: `${window.location.origin}/payment-success?source=onboarding`,
          cancelUrl: `${window.location.origin}/onboarding?step=plan`,
        },
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      } else {
        throw new Error("Lien de paiement indisponible");
      }
    } catch (e: unknown) {
      toast({ title: isFrench ? "Erreur" : "Error", description: e instanceof Error ? e.message : (isFrench ? "Paiement échoué" : "Payment failed"), variant: "destructive" });
      setPlanLoading(null);
    }
  };


  const selectedBusiness = businesses.find(b => b.id === selectedBusinessId) || businesses[0];
  const smartBusinessName = shortReviewBrandName(selectedBusiness?.name);
  const signatureChoice = { mode: signatureMode, name: signatureName, custom: customSignature };
  const signaturePreview = (() => {
    try {
      const chosen = buildReviewSignatureChoice(signatureChoice, isFrench ? "fr" : "en");
      return resolveReviewSignature({
        businessName: selectedBusiness?.name,
        language: isFrench ? "fr" : "en",
        configuredSignature: chosen.signature,
        includeSignature: chosen.include_signature,
      });
    } catch {
      return "";
    }
  })();

  return (
    <div className="reviewai-flow reviewai-flow-page min-h-screen reviewai-wizard-bg flex items-start justify-center px-4 pb-8 sm:px-6">
      <div className="w-full max-w-[560px] space-y-4">
        {/* ClipMotion-style bar: logo on the left, the steps as pills on the right. */}
        <header className="cm-header">
          <RankiLogo className="text-foreground" compactOnMobile />
          <div className="flex min-w-0 items-center gap-2">
            <ol className="cm-steps cm-steps-compact" aria-label={isFrench ? "Progression de l'inscription" : "Signup progress"}>
              {stepPills.map((label, index) => (
                <li key={label} className={index === step ? "on" : index < step ? "done" : undefined} aria-current={index === step ? "step" : undefined}>
                  {label}
                </li>
              ))}
            </ol>
            <LanguageSwitcher variant="dropdown" />
          </div>
        </header>
        <Card className="rounded-none border-0 bg-transparent shadow-none">
          <CardContent className="space-y-6 p-0">
            {step === 0 && (
              <div className="reviewai-flow-step text-center space-y-5 py-3 sm:py-6">
                <div className="h-20 w-20 sm:h-24 sm:w-24 mx-auto rounded-[22px] bg-primary/5 border border-primary/10 flex items-center justify-center">
                  <BrandSparkle className="w-14 h-14 sm:w-16 sm:h-16" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{isFrench ? "Bienvenue sur Reviews AI" : "Welcome to Reviews AI"}</h2>
                <p className="text-sm sm:text-base leading-relaxed text-muted-foreground max-w-md mx-auto">
                  {preSignupPreview
                    ? (isFrench ? "Votre recherche a été conservée. Nous allons retrouver et associer cette fiche à votre compte après la connexion Google Business." : "Your search has been saved. We'll match this listing to your account after you connect Google Business.")
                    : (isFrench ? "Votre compte Google est connecté. Choisissez un établissement, personnalisez vos réponses et démarrez gratuitement." : "Your Google account is connected. Choose a location, personalize your replies and start for free.")}
                </p>
                {FREE_MODE && (
                  <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
                    {isFrench
                      ? "Gratuit pour le moment, sans carte bancaire. Une fois votre établissement choisi, Reviews AI répond aux nouveaux avis et publie des posts sur votre fiche Google automatiquement."
                      : "Free for now, no credit card. Once you choose your location, Reviews AI automatically replies to new reviews and publishes posts on your Google listing."}
                  </p>
                )}
                {preSignupPreview && (
                  <div className="mx-auto w-full max-w-md rounded-2xl border border-primary/25 bg-primary/[0.07] p-4 text-left">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"><Building2 className="h-5 w-5" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[.12em] text-primary">{isFrench ? "Établissement recherché" : "Business you looked up"}</p>
                        <p className="mt-1 font-bold text-foreground">{preSignupPreview.name}</p>
                        {preSignupPreview.address && <p className="mt-1 text-xs text-muted-foreground">{preSignupPreview.address}</p>}
                        {(preSignupPreview.rating !== null || preSignupPreview.reviews !== null) && (
                          <p className="mt-2 text-xs text-muted-foreground">
                            {preSignupPreview.rating !== null ? `★ ${preSignupPreview.rating.toFixed(1)}` : ""}
                            {preSignupPreview.reviews !== null ? ` · ${preSignupPreview.reviews.toLocaleString()} ${isFrench ? "avis publics" : "public reviews"}` : ""}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-600">{isFrench ? "Mémorisé" : "Saved"}</span>
                    </div>
                  </div>
                )}
                <Button size="lg" onClick={next} className="cm-btn">
                  {isFrench ? "Commencer" : "Get started"} <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}

            {step === 1 && (
              <div className="reviewai-flow-step space-y-4">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-primary/10 border border-primary/10 flex items-center justify-center">
                    <Star className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{isFrench ? "Choisissez votre établissement principal" : "Choose your main location"}</h2>
                    <p className="text-sm text-muted-foreground">{isFrench ? "Vous pourrez en ajouter plus tard." : "You can add more later."}</p>
                  </div>
                </div>

                {businesses.length === 0 && discoveredLocations.length > 0 && (
                  <div className="reviewai-soft-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-semibold text-sm text-foreground">
                          {isFrench ? "Vos fiches Google sont disponibles" : "Your Google locations are available"}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {isFrench
                            ? `${discoveredLocations.length} établissements trouvés. Votre connexion Google fonctionne. Choisissez ceux que vous souhaitez gérer.`
                            : `${discoveredLocations.length} locations found. Google is connected. Choose the locations to manage.`}
                        </p>
                      </div>
                    </div>
                    <Button type="button" className="w-full rounded-xl" onClick={() => setLocationSelectionOpen(true)}>
                      {isFrench ? "Sélectionner mes établissements" : "Select my locations"}
                    </Button>
                  </div>
                )}
                {businesses.length === 0 && discoveredLocations.length === 0 && (
                  <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-3">
                    <div className="flex gap-2 text-sm items-start">
                      {discovering ? <Loader2 className="w-5 h-5 shrink-0 animate-spin" /> : <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />}
                      <div>
                        <p className="font-semibold">{discovering
                          ? (isFrench ? "Recherche des fiches Google…" : "Finding Google locations…")
                          : (isFrench ? "Aucune fiche disponible" : "No locations available")}</p>
                        {syncError && <p role="alert" className="mt-1 text-muted-foreground break-words">{syncError}</p>}
                      </div>
                    </div>
                    <Button type="button" variant="outline" className="w-full"
                      disabled={discovering || !hasGoogle} onClick={() => void discoverGoogleLocations()}>
                      {isFrench ? "Rechercher mes fiches" : "Find my Google locations"}
                    </Button>
                    {needsReconnect && (
                      <Button type="button" variant="ghost" className="w-full"
                        disabled={loading || discovering} onClick={handleConnectGoogle}>
                        {isFrench ? "Renouveler l’autorisation Google" : "Renew Google permission"}
                      </Button>
                    )}
                  </div>
                )}
                {businesses.length > 0 && (
                  <RadioGroup value={selectedBusinessId} onValueChange={setSelectedBusinessId} className="space-y-2">
                    {businesses.map(b => (
                      <Label key={b.id} htmlFor={b.id}
                        className="reviewai-soft-card flex items-center gap-3 p-4 hover:border-primary/40 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                        <RadioGroupItem id={b.id} value={b.id} />
                        <span className="font-semibold">{b.name}</span>
                      </Label>
                    ))}
                  </RadioGroup>
                )}

                <div className="flex flex-col-reverse pt-1">
                  <button type="button" className="cm-link" onClick={back}>{isFrench ? "Retour" : "Back"}</button>
                  <Button className="cm-btn" onClick={handleContinueLocation} disabled={!selectedBusinessId || discovering}>{isFrench ? "Continuer" : "Continue"} <ArrowRight className="w-4 h-4 ml-2" /></Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="reviewai-flow-step space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{isFrench ? "Choisissez le ton des réponses IA" : "Set your AI tone"}</h2>
                    <p className="text-sm text-muted-foreground">{isFrench ? "Comment Reviews AI doit-il répondre aux avis ?" : "How should Reviews AI reply to reviews?"}</p>
                  </div>
                </div>

                <RadioGroup value={tone} onValueChange={setTone} className="space-y-2">
                  {TONES.map((t) => (
                    <Label
                      key={t.value}
                      htmlFor={t.value}
                      className="reviewai-soft-card flex items-start gap-3 p-4 hover:border-primary/40 cursor-pointer has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                    >
                      <RadioGroupItem id={t.value} value={t.value} className="mt-0.5" />
                      <div>
                        <div className="font-semibold">{isFrench ? ({friendly: "Chaleureux", professional: "Professionnel", concise: "Concis"} as Record<string,string>)[t.value] : t.label}</div>
                        <div className="text-xs text-muted-foreground">{isFrench ? ({friendly: "Accueillant, naturel et sympathique", professional: "Formel, soigné et fidèle à votre marque", concise: "Court et direct"} as Record<string,string>)[t.value] : t.desc}</div>
                      </div>
                    </Label>
                  ))}
                </RadioGroup>

                <div className="flex flex-col-reverse pt-1">
                  <button type="button" className="cm-link" onClick={back}>{isFrench ? "Retour" : "Back"}</button>
                  <Button className="cm-btn" onClick={next}>{isFrench ? "Continuer" : "Continue"} <ArrowRight className="w-4 h-4 ml-2" /></Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="reviewai-flow-step space-y-4">
                <div className="space-y-3">
                  <div>
                    <h2 className="text-xl font-bold text-foreground">{isFrench ? "Qui signe vos réponses ?" : "Who signs your replies?"}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {isFrench
                        ? "Le nom de l'établissement est détecté et raccourci automatiquement. Vous pouvez le modifier."
                        : "Your business name is automatically detected and shortened. You can change it."}
                    </p>
                    {selectedBusiness?.name && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {isFrench ? "Fiche Google :" : "Google listing:"} <span className="font-medium text-foreground">{selectedBusiness.name}</span>
                        {smartBusinessName && smartBusinessName !== selectedBusiness.name && (
                          <> <span aria-hidden="true">→</span> <span className="font-semibold text-primary">{smartBusinessName}</span></>
                        )}
                      </p>
                    )}
                  </div>

                  <RadioGroup value={signatureMode} onValueChange={(v) => setSignatureMode(v as ReviewSignatureMode)} className="space-y-2">
                    <Label htmlFor="signature-automatic" className="reviewai-soft-card flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem id="signature-automatic" value="automatic" className="mt-1" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                          {isFrench ? "L'équipe + nom intelligent" : "Team + smart business name"}
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{isFrench ? "Recommandé" : "Recommended"}</span>
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {isFrench ? "Ex. : " : "E.g. "}{isFrench ? "L'équipe " + (smartBusinessName || "Votre entreprise") : "The " + (smartBusinessName || "business") + " team"}
                        </span>
                      </span>
                    </Label>

                    <Label htmlFor="signature-business-only" className="reviewai-soft-card flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem id="signature-business-only" value="business_only" className="mt-1" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{isFrench ? "Nom de la marque uniquement" : "Business name only"}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{smartBusinessName || (isFrench ? "Nom de votre marque" : "Your brand name")}</span>
                      </span>
                    </Label>

                    <Label htmlFor="signature-named-team" className="reviewai-soft-card flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem id="signature-named-team" value="named_team" className="mt-1" />
                      <span className="block text-sm font-semibold">{isFrench ? "Choisir un autre nom" : "Choose a different name"}</span>
                    </Label>
                    {signatureMode === "named_team" && (
                      <div className="pl-1 sm:pl-8 space-y-1.5">
                        <Label htmlFor="signature-name" className="text-xs">{isFrench ? "Nom à afficher" : "Display name"}</Label>
                        <Input id="signature-name" className="h-11 rounded-xl bg-background" maxLength={80}
                          value={signatureName} onChange={e => setSignatureName(e.target.value)}
                          placeholder={smartBusinessName || (isFrench ? "Nom de votre enseigne" : "Your business name")} />
                        <p className="text-xs text-muted-foreground">
                          {isFrench ? "Ce nom sera utilisé pour les réponses de tous vos établissements." : "This name will be used for replies across all your locations."}
                        </p>
                      </div>
                    )}

                    <Label htmlFor="signature-custom" className="reviewai-soft-card flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem id="signature-custom" value="custom" className="mt-1" />
                      <span className="block text-sm font-semibold">{isFrench ? "Écrire ma propre signature" : "Write my own signature"}</span>
                    </Label>
                    {signatureMode === "custom" && (
                      <div className="pl-1 sm:pl-8 space-y-1.5">
                        <Label htmlFor="signature-custom-text" className="text-xs">{isFrench ? "Signature personnalisée" : "Custom sign-off"}</Label>
                        <Input id="signature-custom-text" className="h-11 rounded-xl bg-background" maxLength={180}
                          value={customSignature} onChange={e => setCustomSignature(e.target.value)}
                          placeholder={isFrench ? "À bientôt, l'équipe de la boutique" : "Warm regards, our team"} />
                      </div>
                    )}

                    <Label htmlFor="signature-none" className="reviewai-soft-card flex cursor-pointer items-start gap-3 p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem id="signature-none" value="none" className="mt-1" />
                      <span className="block text-sm font-semibold">{isFrench ? "Sans signature" : "No signature"}</span>
                    </Label>
                  </RadioGroup>

                  <div aria-live="polite" className="rounded-2xl border border-primary/15 bg-primary/[0.045] px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-primary">{isFrench ? "Aperçu de la signature" : "Signature preview"}</p>
                    <p className="mt-2 break-words text-sm font-semibold text-foreground">
                      {signaturePreview || (signatureMode === "none"
                        ? (isFrench ? "Aucune signature ne sera ajoutée." : "No sign-off will be added.")
                        : (isFrench ? "Saisissez votre nom pour voir l'aperçu." : "Enter your name to see the preview."))}
                    </p>
                  </div>
                </div>

                {FREE_MODE && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {isFrench
                      ? "Gratuit pour le moment, sans carte bancaire. Une fois activé, Reviews AI répond aux nouveaux avis et publie des posts sur votre fiche Google automatiquement."
                      : "Free for now, no credit card. Once activated, Reviews AI automatically replies to new reviews and publishes posts on your Google listing."}
                  </p>
                )}

                <div className="flex flex-col-reverse pt-1">
                  <button type="button" className="cm-link" onClick={back}>{isFrench ? "Retour" : "Back"}</button>
                  <Button className="cm-btn" onClick={handleSaveAI} disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>{FREE_MODE ? (isFrench ? "Activer gratuitement" : "Activate for free") : (isFrench ? "Continuer vers le paiement" : "Continue to payment")} <ArrowRight className="w-4 h-4 ml-2" /></>}
                  </Button>
                </div>
              </div>
            )}

            {step === PLAN_STEP && (
              <div className="reviewai-flow-step space-y-5">
                <div className="text-center">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                    <Crown className="w-7 h-7 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold">{isFrench ? "Choisissez votre forfait" : "Choose your plan"}</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isFrench ? "7 jours gratuits pour votre premier essai. Moyen de paiement requis, puis prélèvement automatique sauf résiliation avant la fin de l’essai. Après un premier essai déjà utilisé, paiement à la souscription." : "7 days free for your first trial. Payment method required, then automatic billing unless cancelled before the trial ends. Returning customers who already used their trial pay at checkout."}
                  </p>
                </div>

                <div className="cm-seg" role="group" aria-label={isFrench ? "Facturation" : "Billing"}>
                  <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
                    {isFrench ? "Mensuel" : "Monthly"}
                  </button>
                  <button type="button" aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>
                    {isFrench ? "Annuel" : "Yearly"} <span className="cm-pro">-20%</span>
                  </button>
                </div>

                <div className="grid gap-3">
                  {PLANS.map((p) => {
                    const key = billing === "yearly" ? p.keyYearly : p.keyMonthly;
                    const price = billing === "yearly" ? p.yearly : p.monthly;
                    const period = billing === "yearly" ? (isFrench ? "/an" : "/year") : (isFrench ? "/mois" : "/month");
                    const description = isFrench ? p.desc : (p.name === "Starter"
                      ? "AI replies to Google reviews · 1 location"
                      : p.name === "Pro"
                        ? "Reviews + automated SEO & GEO · 3 locations"
                        : "Complete suite · multiple locations");
                    return (
                      <button
                        key={p.name}
                        onClick={() => handleChoosePlan(key)}
                        disabled={planLoading !== null}
                        className={`reviewai-flow-plan ${p.highlight ? "reviewai-flow-plan-featured" : ""} disabled:opacity-60`}
                      >
                        {p.highlight && <span className="cm-badge absolute right-3 top-3">
                           {isFrench ? "Le plus choisi" : "Most popular"}
                         </span>}
                         <div className="font-bold">{p.name}</div>
                        <div className="text-2xl font-extrabold mt-2 tracking-tight">{price}<span className="text-xs font-normal text-muted-foreground">{period}</span></div>
                        <p className="text-xs text-primary font-semibold mt-1">{isFrench ? "0 $ aujourd’hui si éligible · 7 jours d’essai" : "$0 today if eligible · 7-day trial"}</p>
                        <div className="text-xs text-muted-foreground mt-1">{description}</div>
                        <span className="reviewai-flow-card-cta">
                          {planLoading === key
                            ? <><Loader2 className="w-4 h-4 animate-spin" /> {isFrench ? "Connexion à Stripe…" : "Connecting to Stripe…"}</>
                            : <>{isFrench ? "Continuer avec ce forfait" : "Continue with this plan"} <ArrowRight className="w-4 h-4" /></>}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button type="button" className="cm-link" onClick={back}>{isFrench ? "Retour" : "Back"}</button>
              </div>
            )}

          </CardContent>
        </Card>
        <p className="text-center text-[11px] text-muted-foreground px-4 pb-2">
          {isFrench ? "Reviews AI · Configuration sécurisée de votre espace" : "Reviews AI · Secure workspace setup"}
        </p>
      </div>
      {user && <SelectBusinessesDialog
        open={locationSelectionOpen}
        onOpenChange={setLocationSelectionOpen}
        businesses={discoveredLocations}
        maxBusinesses={locationLimit}
        userId={user.id}
        onSuccess={() => {
          setSyncError(null);
          setNeedsReconnect(false);
          void loadBusinesses()
            .then(() => setDiscoveredLocations([]))
            .catch(e => setSyncError(e instanceof Error ? e.message : String(e)));
        }}
      />}
    </div>
  );
};

export default Onboarding;