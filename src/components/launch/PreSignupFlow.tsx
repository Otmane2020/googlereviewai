import { useEffect, useState } from "react";
import { ArrowRight, Check, Loader2, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { RankiLogo } from "@/components/StarlinkoLogo";
import { BrandSparkle } from "@/components/BrandSparkle";
import { GoogleStars, PhotoStrip, categoryOf, photoSrc, type ReviewScan } from "@/components/launch/ReviewScanner";

type Step = "profile" | "scan" | "review" | "post" | "connect";
const ORDER: Step[] = ["profile", "scan", "review", "post", "connect"];

/**
 * The journey before sign-up, one screen per step like ClipMotion's wizard:
 * confirm the Google profile, scan it, show a real review with its AI reply,
 * show a sample Google post, and only then ask for the Google sign-in.
 * Nothing is published and no account exists until the last step.
 */
export function PreSignupFlow({ scan, fr }: { scan: ReviewScan; fr: boolean }) {
  const { place, loadingPlace, reviewIndex, setReviewIndex, reply, drafting, error, draftReply, reset } = scan;
  const { signInWithGoogle } = useAuth();
  const [step, setStep] = useState<Step>("profile");
  const [scanTick, setScanTick] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const reviews = place?.reviews || [];
  const review = reviews[reviewIndex];
  const stepIndex = ORDER.indexOf(step);
  const pills = fr ? ["Fiche", "Scan", "Avis", "Post", "Compte"] : ["Profile", "Scan", "Review", "Post", "Account"];

  // The page behind must not scroll while the wizard is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  // A new business always starts at the first step.
  useEffect(() => { setStep("profile"); }, [place?.name]);

  // Scan: three checks appear one after the other, then the review step opens
  // as soon as the AI reply is ready (or after a short wait if it is slow).
  useEffect(() => {
    if (step !== "scan") return;
    setScanTick(0);
    const timers = [1, 2, 3].map((n) => window.setTimeout(() => setScanTick(n), n * 800));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [step]);
  useEffect(() => {
    if (step !== "scan" || scanTick < 3) return;
    const timer = window.setTimeout(() => setStep("review"), drafting ? 4000 : 500);
    return () => window.clearTimeout(timer);
  }, [step, scanTick, drafting]);

  const go = (next: Step) => {
    setStep(next);
    document.getElementById("presignup-flow")?.scrollTo({ top: 0 });
  };
  const back = () => {
    if (step === "profile") reset();
    else if (step === "review") go("profile");
    else go(ORDER[stepIndex - 1]);
  };

  const connect = async () => {
    if (!place) return;
    setSigningIn(true);
    try {
      sessionStorage.setItem("reviewsai_pre_signup_business", JSON.stringify({
        name: place.name, address: place.formatted_address || "", rating: place.rating ?? null, reviews: place.user_ratings_total ?? null,
      }));
    } catch { /* private browsing: the business is simply picked again after sign-in */ }
    const { error: signInError } = await signInWithGoogle();
    if (signInError) {
      setSigningIn(false);
      toast({ title: fr ? "Connexion Google impossible" : "Google sign-in failed", description: signInError.message, variant: "destructive" });
    }
  };

  // The sample post only uses facts from the public listing; the rating is quoted when it is a strong one.
  const count = place?.user_ratings_total;
  const strongRating = typeof place?.rating === "number" && place.rating >= 4.3 ? place.rating.toFixed(1) : null;
  const samplePost = !place ? "" : fr
    ? `Merci pour votre confiance ! ${count ? `Vous êtes déjà ${count.toLocaleString("fr-FR")} à nous avoir laissé un avis${strongRating ? `, avec une note moyenne de ${strongRating}/5` : ""}. ` : ""}Chaque retour nous aide à mieux vous accueillir. Toute l'équipe de ${place.name} vous attend. À très bientôt !`
    : `Thank you for your trust! ${count ? `${count.toLocaleString("en-US")} of you have already left us a review${strongRating ? `, with an average rating of ${strongRating}/5` : ""}. ` : ""}Every piece of feedback helps us welcome you better. The whole ${place.name} team looks forward to seeing you soon!`;

  return (
    <div id="presignup-flow" role="dialog" aria-modal="true" aria-label={fr ? "Découverte de ReviewsAI" : "ReviewsAI preview"}
      className="reviewai-flow fixed inset-0 z-[70] overflow-y-auto"
      style={{ background: "radial-gradient(90% 50% at 15% -5%, rgba(37,99,235,.34) 0%, transparent 60%), radial-gradient(70% 40% at 95% 0%, rgba(34,197,238,.16) 0%, transparent 60%), #060a16" }}>
      <div className="mx-auto w-full max-w-[520px] px-4 pb-10">
        <header className="cm-header">
          <button type="button" onClick={reset} aria-label={fr ? "Retour à l'accueil" : "Back to home"} className="shrink-0">
            <RankiLogo markOnly />
          </button>
          <ol className="cm-steps" aria-label={fr ? "Étapes" : "Steps"}>
            {pills.map((label, index) => (
              <li key={label} className={index === stepIndex ? "on" : index < stepIndex ? "done" : undefined} aria-current={index === stepIndex ? "step" : undefined}>{label}</li>
            ))}
          </ol>
        </header>

        {/* 1 — the Google profile */}
        {step === "profile" && (
          <section className="reviewai-flow-step">
            <h2 className="text-xl font-bold">{fr ? "C'est bien votre établissement ?" : "Is this your business?"}</h2>
            {!place ? (
              <div className="cm-card mt-4 flex h-64 items-center justify-center">
                {error ? <p role="alert" className="px-6 text-center text-sm font-semibold text-rose-400">{error}</p> : <Loader2 className="h-7 w-7 animate-spin text-sky-300" />}
              </div>
            ) : (
              <div className="cm-card mt-4 overflow-hidden">
                <PhotoStrip refs={place.photoRefs || []} name={place.name} />
                <div className="p-4">
                  <p className="text-lg font-bold leading-tight">{place.name}</p>
                  {typeof place.rating === "number" && (
                    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">{place.rating.toFixed(1)}</span>
                      <GoogleStars value={place.rating} size="h-3.5 w-3.5" />
                      {typeof place.user_ratings_total === "number" && <span>({place.user_ratings_total.toLocaleString()} {fr ? "avis" : "reviews"})</span>}
                    </p>
                  )}
                  {categoryOf(place.types) && <p className="mt-1 text-sm text-sky-300">{categoryOf(place.types)}</p>}
                  {place.formatted_address && (
                    <p className="mt-2 flex items-start gap-1.5 text-sm text-muted-foreground"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{place.formatted_address}</p>
                  )}
                </div>
              </div>
            )}
            <button type="button" className="cm-btn mt-4" disabled={!place} onClick={() => go("scan")}>
              {fr ? "Oui, analyser ma fiche" : "Yes, scan my profile"} <ArrowRight className="h-5 w-5" />
            </button>
            <button type="button" className="cm-link" onClick={reset}>{fr ? "Changer d'établissement" : "Change business"}</button>
          </section>
        )}

        {/* 2 — the scan */}
        {step === "scan" && place && (
          <section className="reviewai-flow-step pt-6 text-center" aria-live="polite">
            <div className="mx-auto h-[84px] w-[84px] animate-spin rounded-full border-4 border-[#1e2b47] border-t-sky-300" />
            <h2 className="mt-6 text-xl font-bold">{fr ? "Analyse en cours…" : "Scanning…"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{place.name}</p>
            <ul className="mx-auto mt-6 max-w-[320px] space-y-2 text-left">
              {[
                fr ? "Fiche Google trouvée" : "Google profile found",
                fr ? "Derniers avis publics lus" : "Latest public reviews read",
                fr ? "Réponse IA rédigée avec votre nom" : "AI reply drafted with your name",
              ].map((label, index) => (
                <li key={label} className={"cm-card flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-opacity " + (scanTick > index ? "opacity-100" : "opacity-35")}>
                  <span className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full " + (scanTick > index ? "cm-grad" : "border border-[#1e2b47]")}>
                    {scanTick > index && <Check className="h-3.5 w-3.5" />}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* 3 — a real review and the AI reply */}
        {step === "review" && place && (
          <section className="reviewai-flow-step">
            <h2 className="text-xl font-bold">{fr ? "La réponse que votre client aurait reçue" : "The reply your customer would have received"}</h2>
            {reviews.length === 0 ? (
              <p className="cm-card mt-4 p-4 text-sm text-muted-foreground">
                {fr ? "Aucun avis public trouvé pour le moment. ReviewsAI répondra dès le premier avis." : "No public reviews yet. ReviewsAI will reply from the very first one."}
              </p>
            ) : (
              <>
                {reviews.length > 1 && (
                  <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={fr ? "Choisir un avis" : "Choose a review"}>
                    {reviews.slice(0, 5).map((r, i) => (
                      <button key={i} type="button" aria-pressed={i === reviewIndex} disabled={drafting}
                        onClick={() => { setReviewIndex(i); void draftReply(place, i); }}
                        className={"min-h-[40px] rounded-full border px-3.5 text-sm font-semibold " + (i === reviewIndex ? "cm-grad border-transparent" : "border-[#1e2b47] bg-[#0e1628] text-foreground")}>
                        {r.rating}★ {r.author_name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                )}
                {review && (
                  <div className="cm-card mt-3 p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1A73E8] text-sm font-semibold text-white">{review.author_name[0]}</span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{review.author_name}</p>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground"><GoogleStars value={review.rating} size="h-3 w-3" /> {review.relative_time_description}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{review.text || (fr ? "(Note sans commentaire)" : "(Rating with no comment)")}</p>
                  </div>
                )}
                <div className="mt-3 rounded-[20px] border-2 border-sky-300/60 bg-[#12203f] p-4" aria-live="polite">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    <span className="cm-badge"><BrandSparkle className="h-3 w-3" /> ReviewsAI</span>
                    {fr ? "Réponse du propriétaire" : "Response from the owner"}
                  </p>
                  {drafting && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> {fr ? "Rédaction en cours…" : "Writing your reply…"}</p>}
                  {!drafting && reply && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{reply}</p>}
                  {!drafting && !reply && (
                    <div className="mt-3">
                      <p role="alert" className="text-sm text-rose-400">{error || (fr ? "La réponse n'a pas pu être rédigée." : "The reply could not be drafted.")}</p>
                      <button type="button" className="cm-link" style={{ margin: "4px 0 0", padding: "6px 0" }} onClick={() => void draftReply(place, reviewIndex)}>{fr ? "Réessayer" : "Try again"}</button>
                    </div>
                  )}
                </div>
                <p className="mt-2 text-center text-xs text-muted-foreground">{fr ? "Aperçu : rien n'est publié sur Google." : "Preview only: nothing is posted to Google."}</p>
              </>
            )}
            <button type="button" className="cm-btn mt-4" onClick={() => go("post")}>{fr ? "Continuer" : "Continue"} <ArrowRight className="h-5 w-5" /></button>
            <button type="button" className="cm-link" onClick={back}>{fr ? "Retour" : "Back"}</button>
          </section>
        )}

        {/* 4 — a sample Google post */}
        {step === "post" && place && (
          <section className="reviewai-flow-step">
            <h2 className="text-xl font-bold">{fr ? "Et vos posts Google, prêts à valider" : "And your Google posts, ready to approve"}</h2>
            <div className="cm-card mt-4 overflow-hidden">
              <div className="flex items-center gap-3 p-4 pb-3">
                <span className="cm-grad flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">{place.name[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{place.name}</p>
                  <p className="text-xs text-muted-foreground">{fr ? "Post Google · exemple" : "Google post · sample"}</p>
                </div>
                <span className="cm-badge">{fr ? "Exemple" : "Sample"}</span>
              </div>
              {place.photoRefs?.[0] && <img src={photoSrc(place.photoRefs[0])} alt="" loading="lazy" className="h-44 w-full object-cover" />}
              <p className="p-4 text-sm leading-relaxed">{samplePost}</p>
            </div>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              {fr ? "Exemple illustratif. Les posts sont inclus à partir de l'offre Pro et restent soumis à votre validation." : "Illustrative sample. Posts are included from the Pro plan and always wait for your approval."}
            </p>
            <button type="button" className="cm-btn mt-4" onClick={() => go("connect")}>{fr ? "Continuer" : "Continue"} <ArrowRight className="h-5 w-5" /></button>
            <button type="button" className="cm-link" onClick={back}>{fr ? "Retour" : "Back"}</button>
          </section>
        )}

        {/* 5 — Google sign-in */}
        {step === "connect" && place && (
          <section className="reviewai-flow-step">
            <h2 className="text-[clamp(28px,8vw,36px)] font-extrabold leading-[1.05]">
              {fr ? <>Activez-le pour <span className="cm-grad-text">{place.name}</span></> : <>Turn it on for <span className="cm-grad-text">{place.name}</span></>}
            </h2>
            <p className="mt-3 text-muted-foreground">{fr ? "Connectez le compte Google qui gère cette fiche." : "Connect the Google account that manages this profile."}</p>
            <ul className="mt-5 space-y-2">
              {(fr
                ? ["Réponse à chaque avis, anciens et nouveaux", "Votre ton et votre signature", "3 réponses offertes, sans carte bancaire"]
                : ["A reply to every review, old and new", "Your tone and your signature", "3 replies on us, no card required"]
              ).map((label) => (
                <li key={label} className="cm-card flex items-center gap-3 px-4 py-3 text-sm font-semibold">
                  <span className="cm-grad flex h-6 w-6 shrink-0 items-center justify-center rounded-full"><Check className="h-3.5 w-3.5" /></span>
                  {label}
                </li>
              ))}
            </ul>
            <button type="button" className="cm-btn mt-5" onClick={connect} disabled={signingIn}>
              {signingIn ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              {fr ? "Continuer avec Google" : "Continue with Google"}
            </button>
            <p className="mt-3 text-center text-sm text-muted-foreground">{fr ? "Vous choisirez votre offre juste après." : "You pick your plan right after."}</p>
            <button type="button" className="cm-link" onClick={back}>{fr ? "Retour" : "Back"}</button>
          </section>
        )}
      </div>
    </div>
  );
}
