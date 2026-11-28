import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowRight, Loader2, MapPin, Search, Star, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandSparkle } from "@/components/BrandSparkle";

type Prediction = { place_id: string; description: string };
type PlaceReview = { author_name: string; rating: number; text?: string; relative_time_description?: string };
type Place = { name: string; formatted_address?: string; rating?: number; user_ratings_total?: number; reviews?: PlaceReview[] };

/**
 * Free scanner: a visitor looks up their own business, sees their latest public
 * Google reviews and gets a real AI reply drafted on the spot. No account needed.
 */
export function ReviewScanner({ fr }: { fr: boolean }) {
  const lang = fr ? "fr" : "en";
  const [query, setQuery] = useState("");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [loadingPlace, setLoadingPlace] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reply, setReply] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    if (place || query.trim().length < 3) {
      setPredictions([]);
      return;
    }
    const id = ++requestId.current;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const { data, error } = await supabase.functions.invoke("search-places", {
          body: { action: "autocomplete", query: query.trim(), language: lang },
        });
        if (error) throw error;
        if (id === requestId.current) setPredictions((data?.predictions || []).slice(0, 5));
      } catch {
        if (id === requestId.current) setPredictions([]);
      } finally {
        if (id === requestId.current) setSearching(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, place, lang]);

  const draftReply = async (target: Place, index: number) => {
    const review = target.reviews?.[index];
    if (!review) return;
    setDrafting(true);
    setReply(null);
    setError(null);
    try {
      const { data, error } = await supabase.functions.invoke("generate-demo-response", {
        body: { review, businessName: target.name, language: lang },
      });
      if (error || !data?.response) throw error || new Error("empty");
      setReply(data.response);
    } catch {
      setError(fr ? "Impossible de rédiger la réponse pour le moment. Réessayez dans un instant." : "We couldn't draft the reply right now. Please try again in a moment.");
    } finally {
      setDrafting(false);
    }
  };

  const choosePlace = async (prediction: Prediction) => {
    setPredictions([]);
    setQuery(prediction.description.split(",")[0]);
    setLoadingPlace(true);
    setError(null);
    setReply(null);
    try {
      const { data, error } = await supabase.functions.invoke("search-places", {
        body: { action: "details", placeId: prediction.place_id, language: lang },
      });
      if (error || !data?.place) throw error || new Error("not found");
      const found: Place = data.place;
      setPlace(found);
      const reviews = found.reviews || [];
      // Start with the newest review that has written feedback, if there is one.
      const firstWithText = Math.max(0, reviews.findIndex((r) => (r.text || "").trim().length > 0));
      setReviewIndex(firstWithText);
      if (reviews.length) void draftReply(found, firstWithText);
    } catch {
      setError(fr ? "Établissement introuvable. Essayez avec le nom et la ville." : "We couldn't load that business. Try its name plus the city.");
    } finally {
      setLoadingPlace(false);
    }
  };

  const reset = () => {
    setPlace(null);
    setReply(null);
    setError(null);
    setQuery("");
  };

  const reviews = place?.reviews || [];
  const review = reviews[reviewIndex];

  return (
    <div className="relative mx-auto w-full max-w-[860px] rounded-[28px] border border-[#DDE4F3] bg-white p-5 shadow-[0_36px_100px_-40px_rgba(19,40,101,.3)] sm:p-8">
      {!place && (
        <div className="relative">
          <label htmlFor="scanner-search" className="mb-2 block text-sm font-bold text-[#1C2B46]">
            {fr ? "Le nom de votre établissement" : "Your business name"}
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-[#D7DFEF] bg-[#FBFCFF] px-4 focus-within:border-[#3B54F5]">
            <Search className="h-5 w-5 shrink-0 text-[#7A8BBB]" />
            <input
              id="scanner-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={fr ? "ex. Café Lumière, Lyon" : "e.g. Blue Door Café, Austin"}
              autoComplete="off"
              className="h-14 w-full bg-transparent text-base text-[#172744] outline-none placeholder:text-[#9AA6BA]"
            />
            {(searching || loadingPlace) && <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#3B54F5]" />}
          </div>
          {predictions.length > 0 && (
            <ul className="absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-2xl border border-[#E2E8F3] bg-white shadow-xl" role="listbox">
              {predictions.map((p) => (
                <li key={p.place_id}>
                  <button type="button" onClick={() => choosePlace(p)} className="flex w-full items-start gap-3 px-4 py-3 text-left text-sm hover:bg-[#F3F6FF]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#3B54F5]" />
                    <span>
                      <span className="block font-bold text-[#1C2B46]">{p.description.split(",")[0]}</span>
                      <span className="block text-xs text-[#7A879C]">{p.description.split(",").slice(1).join(",").trim()}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-[#7A879C]">
            {fr ? "Gratuit, sans compte. Nous utilisons uniquement les avis publics de Google." : "Free, no account needed. We only use your public Google reviews."}
          </p>
        </div>
      )}

      {place && (
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-lg font-extrabold tracking-tight text-[#152443]">{place.name}</p>
              {place.formatted_address && <p className="text-xs text-[#7A879C]">{place.formatted_address}</p>}
            </div>
            <div className="flex items-center gap-3">
              {typeof place.rating === "number" && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8E6] px-3 py-1.5 text-sm font-bold text-[#9A6A00]">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {place.rating.toFixed(1)}
                  {typeof place.user_ratings_total === "number" && <span className="font-medium text-[#B08A3A]">· {place.user_ratings_total} {fr ? "avis" : "reviews"}</span>}
                </span>
              )}
              <button type="button" onClick={reset} className="text-xs font-semibold text-[#3B54F5] hover:underline">
                {fr ? "Changer" : "Change"}
              </button>
            </div>
          </div>

          {reviews.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-[#F5F7FF] p-5 text-sm text-[#596982]">
              {fr ? "Aucun avis public trouvé pour cet établissement." : "No public reviews were found for this business yet."}
            </p>
          ) : (
            <>
              {reviews.length > 1 && (
                <div className="mt-5 flex flex-wrap gap-2" aria-label={fr ? "Choisir un avis" : "Choose a review"}>
                  {reviews.slice(0, 5).map((r, i) => (
                    <button key={i} type="button" aria-pressed={i === reviewIndex} disabled={drafting}
                      onClick={() => { setReviewIndex(i); void draftReply(place, i); }}
                      className={"rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors " + (i === reviewIndex ? "border-[#3B54F5] bg-[#EEF1FF] text-[#334AE3]" : "border-[#E2E7F1] text-[#63718A] hover:border-[#9FB1FE]")}>
                      {r.rating}★ {r.author_name.split(" ")[0]}
                    </button>
                  ))}
                </div>
              )}
              {review && (
                <div className="mt-4 rounded-2xl border border-[#E8ECF5] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#152443]">{review.author_name}</span>
                    <span className="text-[11px] text-[#8C98AD]">{review.relative_time_description}</span>
                  </div>
                  <span className="mt-1 inline-flex gap-0.5" aria-label={review.rating + " / 5"}>
                    {Array.from({ length: 5 }, (_, i) => <Star key={i} className={"h-3.5 w-3.5 " + (i < review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200")} />)}
                  </span>
                  <p className="mt-2 text-sm leading-[1.7] text-[#4D5D75]">{review.text || (fr ? "(Note sans commentaire)" : "(Rating with no comment)")}</p>
                </div>
              )}
              <div className="mt-3 rounded-2xl border border-[#DCE3FF] bg-[#F5F7FF] p-4 sm:p-5" aria-live="polite">
                <span className="mb-2 flex items-center gap-2 text-xs font-bold text-[#344BDC]">
                  <BrandSparkle className="h-4 w-4" /> {fr ? "La réponse que ReviewsAI publierait pour vous" : "The reply ReviewsAI would post for you"}
                </span>
                {drafting && <p className="flex items-center gap-2 text-sm text-[#596982]"><Loader2 className="h-4 w-4 animate-spin" /> {fr ? "Rédaction en cours…" : "Writing your reply…"}</p>}
                {!drafting && reply && <p className="whitespace-pre-line text-sm leading-[1.7] text-[#374763]">{reply}</p>}
                {!drafting && !reply && !error && <p className="flex items-center gap-2 text-sm text-[#596982]"><Wand2 className="h-4 w-4" /> {fr ? "Choisissez un avis." : "Pick a review."}</p>}
              </div>
            </>
          )}

          <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl bg-[#16274C] p-5 text-center text-white sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm font-semibold leading-6">
              {fr ? "Laissez ReviewsAI répondre à chacun de vos avis, anciens et nouveaux, automatiquement." : "Let ReviewsAI answer every review, old and new, automatically."}
            </p>
            <Link to="/auth" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#3048DB]">
              {fr ? "Activer le pilote automatique" : "Turn on autopilot"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-[#C2410C]">{error}</p>}
    </div>
  );
}
