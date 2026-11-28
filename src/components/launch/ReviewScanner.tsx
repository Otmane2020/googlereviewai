import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router-compat";
import { ArrowRight, Loader2, MapPin, Search, Star, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandSparkle } from "@/components/BrandSparkle";

type Prediction = { place_id: string; description: string };
type PlaceReview = { author_name: string; rating: number; text?: string; relative_time_description?: string };
type Place = {
  name: string;
  formatted_address?: string;
  rating?: number;
  user_ratings_total?: number;
  reviews?: PlaceReview[];
  types?: string[];
  photoRefs?: string[];
  opening_hours?: { open_now?: boolean };
};

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const PUBLIC_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const photoSrc = (ref: string) => `${FUNCTIONS_URL}/search-places?photo=${encodeURIComponent(ref)}&apikey=${encodeURIComponent(PUBLIC_KEY)}`;
const IGNORED_TYPES = new Set(["point_of_interest", "establishment", "food", "store"]);
const categoryOf = (types?: string[]) => {
  const type = (types || []).find((t) => !IGNORED_TYPES.has(t));
  return type ? type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "";
};

function GoogleStars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={value.toFixed(1) + " / 5"}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={size + " " + (i < Math.round(value) ? "fill-[#FBBC04] text-[#FBBC04]" : "fill-[#DADCE0] text-[#DADCE0]")} />
      ))}
    </span>
  );
}

/**
 * Free scanner: a visitor looks up their own business, sees their latest public
 * Google reviews and gets a real AI reply drafted on the spot. No account needed.
 * The state lives in a hook so the search box and the result card can sit in
 * different places (search in the hero copy, result in the hero visual).
 */
export type ReviewScan = ReturnType<typeof useReviewScanner>;

export function useReviewScanner(fr: boolean) {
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

  const onQueryChange = (value: string) => {
    if (place) {
      setPlace(null);
      setReply(null);
    }
    setError(null);
    setQuery(value);
  };

  return {
    fr, query, onQueryChange, predictions, searching, place, loadingPlace,
    reviewIndex, setReviewIndex, reply, drafting, error, choosePlace, draftReply, reset,
  };
}

/** The search box: big, obvious, and the main call to action of the page. */
export function ScannerSearch({ scan }: { scan: ReviewScan }) {
  const { fr, query, onQueryChange, predictions, searching, loadingPlace, choosePlace, error, place } = scan;
  return (
    <form
      className="relative"
      role="search"
      onSubmit={(event) => { event.preventDefault(); if (predictions[0]) void choosePlace(predictions[0]); }}
    >
      <label htmlFor="scanner-search" className="mb-2.5 flex items-center justify-center gap-2 text-sm font-bold text-[#1C2B46] lg:justify-start">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34A853] opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#34A853]" /></span>
        {fr ? "Voyez la réponse que vos clients auraient reçue" : "See the reply your customers would have received"}
      </label>
      <div className="flex items-center gap-2 rounded-[20px] border-2 border-[#3B54F5]/25 bg-white p-2 pl-4 shadow-[0_22px_50px_-24px_rgba(59,84,245,.55)] transition focus-within:border-[#3B54F5] focus-within:shadow-[0_22px_60px_-20px_rgba(59,84,245,.7)]">
        <Search className="h-5 w-5 shrink-0 text-[#3B54F5]" />
        <input
          id="scanner-search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={fr ? "Le nom de votre établissement…" : "Type your business name…"}
          autoComplete="off"
          aria-autocomplete="list"
          className="h-12 min-w-0 flex-1 bg-transparent text-base font-medium text-[#172744] outline-none placeholder:font-normal placeholder:text-[#9AA6BA]"
        />
        <button type="submit" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#3B54F5] px-4 text-sm font-bold text-white transition hover:bg-[#2E45DE] sm:px-6">
          {searching || loadingPlace ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          <span className="hidden sm:inline">{fr ? "Analyser" : "Scan free"}</span>
        </button>
      </div>
      {predictions.length > 0 && (
        <ul className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[#E2E8F3] bg-white text-left shadow-2xl" role="listbox">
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
      <p className="mt-3 text-center text-xs text-[#687993] lg:text-left">
        {fr ? "Gratuit, sans compte, 10 secondes. Uniquement vos avis Google publics." : "Free, no account, 10 seconds. We only use your public Google reviews."}
      </p>
      {error && !place && <p role="alert" className="mt-2 text-center text-sm font-semibold text-[#C2410C] lg:text-left">{error}</p>}
    </form>
  );
}

/** The result: the business's real Google profile with an AI owner reply. */
export function ScannerResult({ scan }: { scan: ReviewScan }) {
  const { fr, place, reviewIndex, setReviewIndex, reply, drafting, error, draftReply, reset, loadingPlace } = scan;
  const reviews = place?.reviews || [];
  const review = reviews[reviewIndex];
  if (loadingPlace && !place) {
    return (
      <div className="mx-auto flex h-[420px] w-full max-w-[600px] items-center justify-center rounded-[22px] border border-[#DADCE0] bg-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#3B54F5]" />
      </div>
    );
  }
  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      {place && (
        <div className="shadow-[0_36px_100px_-30px_rgba(19,40,101,.26)] rounded-[22px]">
          {/* Google Business Profile style card, built from the business's public Google data */}
          <div className="overflow-hidden rounded-[22px] border border-[#DADCE0] bg-white font-[Roboto,Arial,sans-serif]">
            <PhotoStrip refs={place.photoRefs || []} name={place.name} />
            <div className="px-5 pb-1 pt-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[22px] font-normal leading-tight text-[#202124]">{place.name}</p>
                  {typeof place.rating === "number" && (
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-[#70757A]">
                      <span className="font-medium text-[#202124]">{place.rating.toFixed(1)}</span>
                      <GoogleStars value={place.rating} size="h-3.5 w-3.5" />
                      {typeof place.user_ratings_total === "number" && <span className="text-[#1A0DAB]">({place.user_ratings_total.toLocaleString()})</span>}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-[#70757A]">
                    {[categoryOf(place.types), place.opening_hours?.open_now === true ? (fr ? "Ouvert" : "Open now") : null].filter(Boolean).join(" · ")}
                  </p>
                  {place.formatted_address && <p className="mt-1 flex items-start gap-1.5 text-sm text-[#3C4043]"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#70757A]" />{place.formatted_address}</p>}
                </div>
                <button type="button" onClick={reset} className="shrink-0 rounded-full border border-[#DADCE0] px-3 py-1.5 text-xs font-medium text-[#1A73E8] hover:bg-[#F1F3F4]">
                  {fr ? "Changer" : "Change"}
                </button>
              </div>
              <div className="mt-4 flex gap-6 border-b border-[#E8EAED] text-sm font-medium text-[#5F6368]" aria-hidden="true">
                <span className="pb-3">{fr ? "Présentation" : "Overview"}</span>
                <span className="border-b-[3px] border-[#1A73E8] pb-3 text-[#1A73E8]">{fr ? "Avis" : "Reviews"}</span>
                <span className="pb-3">{fr ? "Actualités" : "Updates"}</span>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="px-6 py-6 text-sm text-[#5F6368]">
                {fr ? "Aucun avis public trouvé pour cet établissement." : "No public reviews were found for this business yet."}
              </p>
            ) : (
              <div className="px-5 pb-6 pt-4 sm:px-6">
                {reviews.length > 1 && (
                  <div className="mb-4 flex flex-wrap gap-2" aria-label={fr ? "Choisir un avis" : "Choose a review"}>
                    {reviews.slice(0, 5).map((r, i) => (
                      <button key={i} type="button" aria-pressed={i === reviewIndex} disabled={drafting}
                        onClick={() => { setReviewIndex(i); void draftReply(place, i); }}
                        className={"rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " + (i === reviewIndex ? "border-[#1A73E8] bg-[#E8F0FE] text-[#1967D2]" : "border-[#DADCE0] text-[#3C4043] hover:bg-[#F1F3F4]")}>
                        {r.rating}★ {r.author_name.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                )}
                {review && (
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#7B1FA2] text-sm font-medium text-white">{review.author_name[0]}</span>
                      <span className="text-sm font-medium text-[#202124]">{review.author_name}</span>
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-xs text-[#70757A]">
                      <GoogleStars value={review.rating} size="h-3 w-3" /> {review.relative_time_description}
                    </p>
                    <p className="mt-2 text-sm leading-[1.6] text-[#202124]">{review.text || (fr ? "(Note sans commentaire)" : "(Rating with no comment)")}</p>

                    <div className="ml-4 mt-4 border-l-2 border-[#DADCE0] pl-4" aria-live="polite">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium text-[#202124]">{fr ? "Réponse du propriétaire" : "Response from the owner"}</span>
                        <span className="text-xs text-[#70757A]">{fr ? "à l'instant" : "just now"}</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF1FF] px-2 py-0.5 text-[10px] font-bold text-[#3B54F5]"><BrandSparkle className="h-3 w-3" /> ReviewsAI</span>
                      </p>
                      {drafting && <p className="mt-2 flex items-center gap-2 text-sm text-[#5F6368]"><Loader2 className="h-4 w-4 animate-spin" /> {fr ? "Rédaction en cours…" : "Writing your reply…"}</p>}
                      {!drafting && reply && <p className="mt-2 whitespace-pre-line text-sm leading-[1.6] text-[#3C4043]">{reply}</p>}
                      {!drafting && !reply && !error && <p className="mt-2 flex items-center gap-2 text-sm text-[#5F6368]"><Wand2 className="h-4 w-4" /> {fr ? "Choisissez un avis." : "Pick a review."}</p>}
                    </div>
                  </div>
                )}
                <p className="mt-5 text-[11px] text-[#70757A]">
                  {fr ? "Aperçu : rien n'est publié sur Google tant que vous n'avez pas connecté votre fiche." : "Preview only: nothing is posted to Google until you connect your profile."}
                </p>
              </div>
            )}
          </div>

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

export function ReviewScanner({ fr }: { fr: boolean }) {
  const scan = useReviewScanner(fr);
  return (
    <div className="mx-auto w-full max-w-[860px] space-y-6">
      <ScannerSearch scan={scan} />
      <ScannerResult scan={scan} />
    </div>
  );
}

/** Up to three real photos from the business's Google listing, laid out like Google's profile header. */
function PhotoStrip({ refs, name }: { refs: string[]; name: string }) {
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const usable = refs.filter((ref) => !failed[ref]).slice(0, 3);
  if (usable.length === 0) {
    return <div className="h-40 bg-[linear-gradient(135deg,#E8F0FE,#FCE8E6_55%,#FEF7E0)] sm:h-52" aria-hidden="true" />;
  }
  const img = (ref: string, className: string, index: number) => (
    <img key={ref} src={photoSrc(ref)} alt={index === 0 ? name : ""} loading="lazy" decoding="async"
      onError={() => setFailed((current) => ({ ...current, [ref]: true }))}
      className={"h-full w-full object-cover " + className} />
  );
  if (usable.length === 1) return <div className="h-48 sm:h-64">{img(usable[0], "", 0)}</div>;
  return (
    <div className="grid h-48 grid-cols-3 gap-0.5 sm:h-64">
      <div className="col-span-2 min-h-0">{img(usable[0], "", 0)}</div>
      <div className="grid min-h-0 gap-0.5" style={{ gridTemplateRows: `repeat(${usable.length - 1}, minmax(0, 1fr))` }}>
        {usable.slice(1).map((ref, i) => <div key={ref} className="min-h-0">{img(ref, "", i + 1)}</div>)}
      </div>
    </div>
  );
}
