import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import {
  ArrowRight, ArrowUpRight, Bell, CheckCheck,
  CircleCheck, Clock3, Globe2, History, Layers3, MapPin, Menu, MessageSquareText, Pause, Play,
  MousePointer2, Send, ShieldCheck, Sparkles, Star, TrendingUp, Wand2, X,
} from "lucide-react";
import { RankiLogo } from "@/components/StarlinkoLogo";
import { BrandSparkle } from "@/components/BrandSparkle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { RankiPricingSection } from "@/components/ranki/RankiPricingSection";
import { FAQSection } from "@/components/FAQSection";
import { ScannerResult, ScannerSearch, categoryOf, useReviewScanner } from "@/components/launch/ReviewScanner";


// The first fold is orchestrated in CSS, before hydration. Scroll reveals are
// progressive enhancement: all copy stays in the server-rendered HTML.
const landingMotionStyles = `
.reviewsai-launch main [id] { scroll-margin-top: 88px; }
@media (prefers-reduced-motion: no-preference) {
  html:has(.reviewsai-launch) { scroll-behavior: smooth; }
  @supports (animation-timeline: scroll()) {
    .reviewsai-launch .reviewsai-scroll-progress {
      transform-origin: left;
      animation: reviewsai-demo-progress linear both;
      animation-timeline: scroll(root block);
    }
  }
  .reviewsai-launch {
    --motion-ease: cubic-bezier(.16,1,.3,1);
    --motion-distance: 26px;
    --motion-tempo: 1;
  }
  .reviewsai-launch [data-hero-item],\n  .reviewsai-launch [data-hero-actions] > *,\n  .reviewsai-launch [data-hero-trust] > * {
    animation: reviewsai-rise 780ms var(--motion-ease) backwards;
    animation-delay: calc(var(--hero-order, 0) * 95ms * var(--motion-tempo));
  }
  .reviewsai-launch .reviewsai-demo-progress {
    transform-origin: left center;
    animation: reviewsai-demo-progress 5500ms linear both;
  }
  .reviewsai-launch .reviewsai-review-swap {
    animation: reviewsai-review-swap 700ms var(--motion-ease) backwards !important;
  }
  .reviewsai-launch .reviewsai-reply-reveal {
    animation: reviewsai-reply-reveal 820ms var(--motion-ease) 180ms backwards !important;
  }
  .reviewsai-launch .reviewsai-status-pop {
    animation: reviewsai-status-pop 500ms var(--motion-ease) 680ms backwards !important;
  }
  .reviewsai-launch .reviewsai-reply-surface:has(.reviewsai-reply-reveal)::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, #6B85FF, transparent);
    pointer-events: none;
    animation: reviewsai-scan 1000ms var(--motion-ease) both;
  }
  @keyframes reviewsai-demo-progress {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }
  @keyframes reviewsai-review-swap {
    from { opacity: 0; transform: translateX(20px) scale(.98); }
    to { opacity: 1; transform: none; }
  }
  @keyframes reviewsai-reply-reveal {
    from { opacity: 0; transform: translateY(14px); clip-path: inset(0 0 100% 0); }
    to { opacity: 1; transform: none; clip-path: inset(0 0 0 0); }
  }
  @keyframes reviewsai-status-pop {
    from { opacity: 0; transform: translateY(9px) scale(.95); }
    to { opacity: 1; transform: none; }
  }
  @keyframes reviewsai-scan {
    0% { opacity: 0; transform: translateY(0); }
    15% { opacity: 1; }
    80% { opacity: .8; }
    100% { opacity: 0; transform: translateY(100px); }
  }
  .reviewsai-launch [data-hero-title] {
    animation-name: reviewsai-title-in;
    animation-duration: 850ms;
  }
  .reviewsai-launch [data-hero-accent] {
    animation: reviewsai-accent-in 900ms var(--motion-ease) backwards;
    animation-delay: calc(180ms * var(--motion-tempo));
  }
  .reviewsai-launch [data-hero-actions] > :nth-child(1) { --hero-order: 3; }
  .reviewsai-launch [data-hero-actions] > :nth-child(2) { --hero-order: 4; }
  .reviewsai-launch [data-hero-trust] > :nth-child(1) { --hero-order: 5; }
  .reviewsai-launch [data-hero-trust] > :nth-child(2) { --hero-order: 6; }
  .reviewsai-launch [data-hero-trust] > :nth-child(3) { --hero-order: 7; }
  .reviewsai-launch [data-hero-order="1"] { --hero-order: 1; }
  .reviewsai-launch [data-hero-order="2"] { --hero-order: 2; }
  .reviewsai-launch [data-motion="section"] > span { display: inline-block; }
  .reviewsai-launch .reviewsai-motion-wait {
    opacity: 0;
    translate: 0 var(--motion-distance);
  }
  .reviewsai-launch .reviewsai-motion-wait:focus-within {
    opacity: 1;
    translate: none;
  }
  .reviewsai-launch .reviewsai-menu-enter > a,
  .reviewsai-launch .reviewsai-menu-enter > div {
    animation: reviewsai-rise 400ms var(--motion-ease) backwards;
  }
  .reviewsai-launch .reviewsai-menu-enter > :nth-child(2) { animation-delay: 35ms; }
  .reviewsai-launch .reviewsai-menu-enter > :nth-child(3) { animation-delay: 70ms; }
  .reviewsai-launch .reviewsai-menu-enter > :nth-child(4) { animation-delay: 105ms; }
  .reviewsai-launch .reviewsai-menu-enter > :nth-child(5) { animation-delay: 140ms; }
  .reviewsai-launch .reviewsai-demo-enter {
    animation: reviewsai-rise 500ms var(--motion-ease) backwards;
  }
  .reviewsai-launch .reviewsai-demo-enter [data-demo-part="star"] {
    animation: reviewsai-pop 450ms var(--motion-ease) backwards;
  }
  .reviewsai-launch [data-demo-part="star"]:nth-child(2) { --star-delay: 45ms; }
  .reviewsai-launch [data-demo-part="star"]:nth-child(3) { --star-delay: 90ms; }
  .reviewsai-launch [data-demo-part="star"]:nth-child(4) { --star-delay: 135ms; }
  .reviewsai-launch [data-demo-part="star"]:nth-child(5) { --star-delay: 180ms; }
  .reviewsai-launch .reviewsai-demo-enter [data-demo-part="star"] {
    animation-delay: var(--star-delay, 0ms);
  }
  @keyframes reviewsai-rise {
    from { opacity: 0; translate: 0 var(--motion-distance); }
    to { opacity: 1; translate: 0 0; }
  }
  @keyframes reviewsai-title-in {
    from { opacity: 0; translate: 0 30px; }
    to { opacity: 1; translate: 0 0; }
  }
  @keyframes reviewsai-accent-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes reviewsai-pop {
    from { opacity: 0; scale: .55; rotate: -12deg; }
    to { opacity: 1; scale: 1; rotate: 0deg; }
  }
  @keyframes reviewsai-demo-shell {
    from { opacity: 0; translate: 24px 24px; scale: .97; }
    to { opacity: 1; translate: 0 0; scale: 1; }
  }
  @media (min-width: 1024px) {
    .reviewsai-launch [data-demo-part="shell"] {
      animation: reviewsai-demo-shell 950ms var(--motion-ease) 130ms backwards;
    }
    .reviewsai-launch [data-demo-part="chrome"],
    .reviewsai-launch [data-demo-part="workspace"],
    .reviewsai-launch [data-demo-part="tabs"],
    .reviewsai-launch [data-demo-part="review"],
    .reviewsai-launch [data-demo-part="reply"],
    .reviewsai-launch [data-demo-part="reply-text"],
    .reviewsai-launch [data-demo-part="signature"],
    .reviewsai-launch [data-demo-part="status"],
    .reviewsai-launch [data-demo-part="badge"] {
      animation: reviewsai-rise 650ms var(--motion-ease) var(--demo-delay, 0ms) backwards;
    }
    .reviewsai-launch [data-demo-part="chrome"] { --demo-delay: 220ms; }
    .reviewsai-launch [data-demo-part="workspace"] { --demo-delay: 300ms; }
    .reviewsai-launch [data-demo-part="tabs"] { --demo-delay: 380ms; }
    .reviewsai-launch [data-demo-part="review"] { --demo-delay: 460ms; }
    .reviewsai-launch [data-demo-part="star"] {
      animation: reviewsai-pop 450ms var(--motion-ease) calc(550ms + var(--star-delay, 0ms)) backwards;
    }
    .reviewsai-launch [data-demo-part="reply"] { --demo-delay: 660ms; }
    .reviewsai-launch [data-demo-part="reply-text"] { --demo-delay: 740ms; }
    .reviewsai-launch [data-demo-part="signature"] { --demo-delay: 820ms; }
    .reviewsai-launch [data-demo-part="status"] { --demo-delay: 900ms; }
    .reviewsai-launch [data-demo-part="badge"] { --demo-delay: 990ms; }
    .reviewsai-launch .reviewsai-demo-enter[data-demo-part] { --demo-delay: 0ms; }
    .reviewsai-launch .reviewsai-demo-enter [data-demo-part="star"] {
      animation-delay: var(--star-delay, 0ms);
    }
  }
  @media (max-width: 767px) {
    .reviewsai-launch { --motion-distance: 16px; --motion-tempo: .58; }
    .reviewsai-launch [data-hero-item], .reviewsai-launch [data-hero-accent] {
      animation-duration: 570ms;
    }
  }
  @media (hover: hover) and (pointer: fine) {
    .reviewsai-launch main article [data-motion-icon] {
      transition: transform 420ms var(--motion-ease);
    }
    .reviewsai-launch main article:hover [data-motion-icon] {
      transform: translateY(-4px) rotate(-5deg) scale(1.09);
    }
  }
  .reviewsai-launch :focus-visible {
    animation: none !important;
    opacity: 1 !important;
    translate: none !important;
  }
}
@media (prefers-reduced-motion: reduce) {
  .reviewsai-launch *, .reviewsai-launch *::before, .reviewsai-launch *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
  .reviewsai-launch .reviewsai-motion-wait { opacity: 1; translate: none; }
  .reviewsai-launch .reviewsai-demo-progress { display: none; }
}
`;

function useLandingMotion(fr: boolean) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = root.current?.querySelector("main");
    if (!main || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const compact = window.matchMedia("(max-width: 767px)");
    const stacked = window.matchMedia("(max-width: 1023px)");
    const running = new Map<HTMLElement, Animation>();
    const targets = new Map<HTMLElement, { delay: number; kind: string }>();

    const add = (el: Element, delay = 0, kind = "rise") => {
      if (!(el instanceof HTMLElement || el instanceof SVGElement)) return;
      const target = el as HTMLElement;
      if (targets.has(target)) return;
      targets.set(target, { delay, kind });
    };
    const group = (el: Element, selector: string, offset = 0) => {
      el.querySelectorAll(selector).forEach((child, i) => add(child, offset + Math.min(i, 5) * 65));
    };
    main.querySelectorAll('[data-motion="section"]').forEach((el) => {
      group(el, ":scope > span, :scope > h2, :scope > p, :scope > a, :scope > div > span");
    });
    main.querySelectorAll('[data-motion="card"]').forEach((el) => {
      const offset = compact.matches ? 0 : Number((el as HTMLElement).dataset.motionDelay || 0);
      add(el, offset, "card");
      group(el, ":scope > span:not(.pointer-events-none), :scope > h3, :scope > p, :scope > a, :scope > div:not(.pointer-events-none)", offset + 90);
    });
    main.querySelectorAll("#pricing h2, #pricing h2 + p, #pricing .grid > *, #pricing .grid > * > h3, #pricing .grid > * > p, #pricing .grid > * > ul > li, #pricing .grid > * > div:last-child, #faq h2, #faq h2 + p, #faq [data-state][data-orientation]:not([role=region])").forEach((el) => {
      const index = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) : 0;
      add(el, Math.min(index, 4) * 55);
    });
    main.querySelectorAll("[data-scroll-extra]").forEach((el) => add(el, 45));
    if (stacked.matches) {
      main.querySelectorAll("[data-demo-part]").forEach((el) => {
        const kind = el.getAttribute("data-demo-part");
        if (kind === "star") {
          const index = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) : 0;
          add(el, index * 50, "star");
        } else if (kind !== "shell") {
          const delays: Record<string, number> = { chrome: 0, workspace: 40, tabs: 80, review: 100, reply: 130, "reply-text": 155, signature: 180, status: 200, badge: 140 };
          add(el, delays[kind || ""] || 0);
        }
      });
    }

    // Read bounds before writing styles. Only pre-hide blocks below the fold;
    // already visible content never flashes out after hydration.
    const pending = [...targets.keys()].filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.height > 0 && rect.width > 0 && rect.top >= window.innerHeight + 12;
    });
    pending.forEach((el) => el.classList.add("reviewsai-motion-wait"));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        observer.unobserve(el);
        const wasPending = el.classList.contains("reviewsai-motion-wait");
        el.classList.remove("reviewsai-motion-wait");
        if (!wasPending || reduced.matches || el.contains(document.activeElement)) continue;
        const config = targets.get(el);
        if (!config) continue;
        const distance = compact.matches ? 24 : config.kind === "card" ? 46 : 32;
        const keyframes: Keyframe[] = config.kind === "star"
          ? [{ opacity: 0, scale: ".6", rotate: "-12deg" }, { opacity: 1, scale: "1", rotate: "0deg" }]
          : [{ opacity: 0, translate: `0 ${distance}px` }, { opacity: 1, translate: "0 0" }];
        const animation = el.animate(keyframes, {
          duration: compact.matches ? 600 : config.kind === "card" ? 900 : 750,
          delay: Math.min(config.delay * (compact.matches ? .55 : 1), 300),
          easing: "cubic-bezier(.16,1,.3,1)",
          fill: "backwards",
        });
        running.set(el, animation);
        animation.onfinish = animation.oncancel = () => running.delete(el);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });

    const clear = () => {
      observer.disconnect();
      pending.forEach((el) => el.classList.remove("reviewsai-motion-wait"));
      running.forEach((animation) => animation.cancel());
      running.clear();
    };
    const onPreferenceChange = () => { if (reduced.matches) clear(); };
    const onFocus = (event: FocusEvent) => {
      const focused = event.target;
      if (!(focused instanceof Element)) return;
      targets.forEach((_, el) => {
        if (el.contains(focused)) {
          el.classList.remove("reviewsai-motion-wait");
          running.get(el)?.cancel();
          observer.unobserve(el);
        }
      });
    };
    reduced.addEventListener("change", onPreferenceChange);
    // On crossing the desktop breakpoint, reveal pending content immediately.
    stacked.addEventListener("change", clear);
    main.addEventListener("focusin", onFocus);
    pending.forEach((el) => observer.observe(el));
    return () => {
      clear();
      reduced.removeEventListener("change", onPreferenceChange);
      stacked.removeEventListener("change", clear);
      main.removeEventListener("focusin", onFocus);
    };
  }, [fr]);

  return root;
}

function Stars({ count = 5 }: { count?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={count + " / 5"}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star key={index} data-demo-part="star" aria-hidden="true" className={"h-3.5 w-3.5 " + (index < count ? "fill-amber-400 text-amber-400" : "text-slate-200")} />
      ))}
    </span>
  );
}

/** A clearly labeled product walkthrough, not a live customer review or fake metric. */
function ReviewWorkflowDemo({ fr }: { fr: boolean }) {
  const [reviewKind, setReviewKind] = useState<"positive" | "critical">("positive");
  const [showReply, setShowReply] = useState(true);
  const [demoTouched, setDemoTouched] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [demoVisible, setDemoVisible] = useState(false);
  const [demoHover, setDemoHover] = useState(false);
  const [demoFocus, setDemoFocus] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = demoRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setDemoVisible(entry.isIntersecting && entry.intersectionRatio >= .25), { threshold: [.25] });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!autoplay || !demoVisible || demoHover || demoFocus || !showReply) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const timer = window.setInterval(() => {
      if (document.hidden || reduced.matches) return;
      setDemoTouched(true);
      setReviewKind((kind) => kind === "positive" ? "critical" : "positive");
    }, 5500);
    return () => window.clearInterval(timer);
  }, [autoplay, demoVisible, demoHover, demoFocus, showReply]);
  const positive = reviewKind === "positive";
  const review = positive
    ? {
        author: "Camille D.", rating: 5,
        en: "Beautiful coffee table, exactly as described. Fast delivery and really helpful team!",
        fr: "Très belle table basse, conforme à la description. Livraison rapide et équipe très à l'écoute !",
      }
    : {
        author: "Alex M.", rating: 2,
        en: "The delivery was later than expected. I would have appreciated more updates.",
        fr: "La livraison a pris plus de temps que prévu. J'aurais aimé être mieux informé.",
      };
  const response = positive
    ? fr
      ? "Merci beaucoup Camille pour votre retour ! Nous sommes ravis que la table et notre accompagnement vous aient plu. À bientôt !"
      : "Thank you, Camille! We're delighted you love the table and had a great experience with our team. See you again soon!"
    : fr
      ? "Merci Alex de nous avoir fait part de votre expérience. Nous sommes désolés pour le manque de suivi et allons faire le point avec notre équipe."
      : "Thank you for sharing your experience, Alex. We're sorry the updates were not clear enough and will review this with our team.";

  return (
    <div ref={demoRef} data-demo-part="shell" onMouseEnter={() => setDemoHover(true)} onMouseLeave={() => setDemoHover(false)} onFocusCapture={() => setDemoFocus(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDemoFocus(false); }} className="relative mx-auto w-full max-w-[600px]">
      <div className="pointer-events-none absolute -inset-8 rounded-[48px] bg-gradient-to-br from-[#3B54F5]/15 via-[#B7C5FF]/10 to-[#34A853]/15 blur-3xl" />
      <div className="relative overflow-hidden rounded-[25px] border border-border bg-card shadow-[0_36px_100px_-30px_rgba(19,40,101,.26)]">
        <div data-demo-part="chrome" className="flex h-12 items-center gap-2 border-b border-border px-5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF6E69]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFCC58]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#51C994]" />
          <span className="ml-3 inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-card px-3 py-1.5 text-[10px] font-medium text-muted-foreground">
            <ShieldCheck className="h-3 w-3" /> reviewsai.store / reviews
          </span>
          <span className="ml-auto rounded-full bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
            {fr ? "Aperçu produit" : "Product preview"}
          </span>
        </div>
        <div className="flex min-h-[420px]">
          <aside className="hidden w-[68px] shrink-0 flex-col items-center gap-5 border-r border-border bg-card py-5 sm:flex">
            <BrandSparkle className="h-9 w-9 object-contain" />
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <MessageSquareText className="h-5 w-5" />
            </div>
            <Bell className="h-[18px] w-[18px] text-muted-foreground" />
            <TrendingUp className="h-[18px] w-[18px] text-muted-foreground" />
            <Layers3 className="h-[18px] w-[18px] text-muted-foreground" />
          </aside>
          <div className="min-w-0 flex-1 p-4 sm:p-6">
            <div data-demo-part="workspace" className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">
                  {fr ? "ESPACE AVIS" : "REVIEW WORKSPACE"}
                </p>
                <h3 className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                  {fr ? "Vos avis, au même endroit." : "All your reviews. One place."}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-[#36B972]" />
                {fr ? "Connecté à Google" : "Google connected"}
              </span>
            </div>

            <div data-demo-part="tabs" className="cm-seg mt-5" aria-label={fr ? "Choisir un exemple d'avis" : "Choose a sample review"}>
              <button type="button" aria-pressed={positive} onClick={() => { setAutoplay(false); setDemoTouched(true); setReviewKind("positive"); setShowReply(true); }}>
                {fr ? "Avis positif" : "Positive review"}
              </button>
              <button type="button" aria-pressed={!positive} onClick={() => { setAutoplay(false); setDemoTouched(true); setReviewKind("critical"); setShowReply(true); }}>
                {fr ? "Avis négatif" : "Critical review"}
              </button>
            </div>

            <div key={reviewKind} data-demo-part="review" className={(demoTouched ? "reviewsai-demo-enter reviewsai-review-swap " : "") + "mt-4 rounded-2xl border border-border bg-card p-4 shadow-[0_8px_28px_-20px_rgba(29,47,94,.3)] sm:p-5"}>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                  {review.author[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-sm font-bold text-foreground">{review.author}</span>
                    <span className="text-[10px] text-muted-foreground">{fr ? "Exemple" : "Sample"}</span>
                  </div>
                  <div className="mt-0.5"><Stars count={review.rating} /></div>
                  <p className="mt-2.5 text-[13px] leading-[1.65] text-foreground">{fr ? review.fr : review.en}</p>
                </div>
              </div>
            </div>

            <div data-demo-part="reply" className="reviewsai-reply-surface relative mt-3 overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-bold text-primary">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-card"><BrandSparkle className="h-4 w-4" /></span>
                  {fr ? "Réponse rédigée par ReviewsAI" : "Reply written by ReviewsAI"}
                </span>
                <span className="rounded-full border border-border bg-card px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                  {fr ? "Pilote automatique" : "Autopilot"}
                </span>
              </div>
              {showReply ? (
                <div aria-live={autoplay ? "off" : "polite"}>
                  <p key={reviewKind} data-demo-part="reply-text" className={(demoTouched ? "reviewsai-reply-reveal " : "") + "text-[13px] leading-[1.7] text-foreground"}>{response}</p>
                  <p data-demo-part="signature" className="mt-2.5 whitespace-pre-line text-[13px] font-semibold text-foreground">
                    {fr ? "— L'équipe Sweet Deco" : "— The Sweet Deco team"}
                  </p>
                  <div key={reviewKind + "-status"} data-demo-part="status" className={(demoTouched ? "reviewsai-status-pop " : "") + "mt-4 flex flex-wrap items-center gap-2"}>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[11px] font-bold text-white">
                      <CheckCheck className="h-3.5 w-3.5" /> {fr ? "Publié sur Google" : "Posted to Google"}
                    </span>
                    <button type="button" onClick={() => { setAutoplay(false); setDemoTouched(true); setShowReply(false); }} className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-card">
                      {fr ? "Modifier l'exemple" : "Edit example"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="rounded-lg border border-dashed border-border bg-card p-3 text-xs text-muted-foreground">
                    {fr ? "Votre équipe peut modifier une réponse avant publication." : "Your team can edit a reply before publishing it."}
                  </p>
                  <button type="button" onClick={() => { setDemoTouched(true); setShowReply(true); }} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    <Wand2 className="h-3.5 w-3.5" /> {fr ? "Afficher la réponse IA" : "Show AI reply"}
                  </button>
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{fr ? "Démo interactive" : "Interactive demo"}</span>
              <button type="button" onClick={() => { setAutoplay((value) => !value); setShowReply(true); }} aria-label={autoplay ? (fr ? "Mettre la démo en pause" : "Pause demo") : (fr ? "Relancer la démo" : "Play demo")} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-primary hover:bg-primary/15">
                {autoplay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoplay ? (fr ? "Pause" : "Pause") : (fr ? "Lecture" : "Play")}
              </button>
            </div>
            <div aria-hidden="true" className="mt-2 h-[3px] overflow-hidden rounded-full bg-primary/15">
              <div key={reviewKind + String(autoplay) + String(demoVisible) + String(demoHover) + String(demoFocus)} className={autoplay && demoVisible && !demoHover && !demoFocus && showReply ? "reviewsai-demo-progress h-full rounded-full bg-primary" : "h-full w-0 rounded-full bg-primary"} />
            </div>
            <p className="mt-3 text-center text-[10px] text-muted-foreground">
              {fr ? "Démonstration illustrative. Aucun avis réel n'est utilisé." : "Illustrative demo. No real customer reviews are used."}
            </p>
          </div>
        </div>
      </div>
      <div data-demo-part="badge" className="pointer-events-none absolute -bottom-6 -left-4 hidden items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 shadow-xl sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400"><CircleCheck className="h-5 w-5" /></span>
        <span>
          <span className="block text-[10px] text-muted-foreground">{fr ? "Une voix fidèle à votre marque" : "Your brand, your voice"}</span>
          <span className="block text-xs font-bold text-foreground">{fr ? "Des réponses naturelles" : "Replies that sound human"}</span>
        </span>
      </div>
    </div>
  );
}

const faqCopy = {
  en: [
    { question: "Do I have to do anything once it's set up?", answer: "No. Once your Google Business Profile is connected and autopilot is on, ReviewsAI drafts and publishes a reply to each new review in your brand voice. You can choose to auto-publish only 4–5 star replies and approve critical ones yourself." },
    { question: "What about the reviews I never answered?", answer: "ReviewsAI can work through your backlog of unanswered reviews too, so your profile looks cared-for from day one." },
    { question: "How does this help me on Google and in ChatGPT?", answer: "Google says replying to reviews shows customers you value them, and an active, well-answered profile is a stronger local signal. AI assistants like ChatGPT build their recommendations from what they can find about you online, including your reviews and your replies. ReviewsAI keeps that public picture fresh and checks every week whether AI answer engines mention your business. No tool can guarantee a ranking or a recommendation." },
    { question: "Will the replies sound robotic?", answer: "No. Each reply is based on the customer's actual words and rating, in the review's language, with your tone and a short signature such as “The Sweet Deco team.” You can edit tone, length and signature at any time." },
    { question: "Can I try it without paying?", answer: "Yes. Scan your business on this page for free, then connect your profile and get 3 complimentary AI replies, no card required." },
    { question: "Can I manage more than one location?", answer: "Yes. Starter supports 1 Google Business Profile location, Pro supports up to 3, and Business is designed for unlimited locations." },
  ],
  fr: [
    { question: "Dois-je faire quelque chose une fois configuré ?", answer: "Non. Une fois votre fiche Google connectée et le pilote automatique activé, ReviewsAI rédige et publie une réponse à chaque nouvel avis, avec le ton de votre marque. Vous pouvez publier automatiquement uniquement les réponses aux avis 4 et 5 étoiles et valider vous-même les avis critiques." },
    { question: "Et les avis auxquels je n'ai jamais répondu ?", answer: "ReviewsAI peut aussi traiter vos anciens avis sans réponse, pour que votre fiche paraisse suivie dès le premier jour." },
    { question: "En quoi cela m'aide sur Google et ChatGPT ?", answer: "Google indique que répondre aux avis montre aux clients que vous les écoutez, et une fiche active et suivie envoie un meilleur signal local. Les assistants IA comme ChatGPT construisent leurs recommandations à partir de ce qu'ils trouvent sur vous en ligne, dont vos avis et vos réponses. ReviewsAI garde cette image à jour et vérifie chaque semaine si les moteurs de réponse IA citent votre établissement. Aucun outil ne peut garantir un classement ou une recommandation." },
    { question: "Les réponses vont-elles sonner robotiques ?", answer: "Non. Chaque réponse part des mots et de la note du client, dans la langue de l'avis, avec votre ton et une signature courte comme « L'équipe Sweet Deco ». Ton, longueur et signature sont modifiables à tout moment." },
    { question: "Puis-je essayer sans payer ?", answer: "Oui. Analysez gratuitement votre établissement sur cette page, puis connectez votre fiche et profitez de 3 réponses IA offertes, sans carte bancaire." },
    { question: "Puis-je gérer plusieurs établissements ?", answer: "Oui. Starter comprend 1 établissement Google Business Profile, Pro jusqu'à 3, et Business permet de gérer un nombre illimité d'établissements." },
  ],
};


/** Guided pre-signup preview: real Google listing first, clearly labeled AI simulation second. */
function RecommendationPreview({ scan, fr }: { scan: ReturnType<typeof useReviewScanner>; fr: boolean }) {
  const place = scan.place;
  if (!place) return null;
  const category = categoryOf(place.types) || (fr ? "établissement local" : "local business");
  const location = place.formatted_address?.split(",").slice(-2).join(",").trim();
  const score = typeof place.rating === "number"
    ? (fr ? ` Sa fiche affiche ${place.rating.toFixed(1)}/5 sur ${place.user_ratings_total ?? 0} avis publics.` : ` Its profile shows ${place.rating.toFixed(1)}/5 from ${place.user_ratings_total ?? 0} public reviews.`)
    : "";
  const [stage, setStage] = useState<"google" | "assistant">("google");
  useEffect(() => { setStage("google"); }, [place.name]);
  return (
    <section className="mx-auto mt-5 w-full max-w-[600px] overflow-hidden rounded-[24px] border border-border bg-card shadow-[0_24px_70px_-38px_rgba(27,65,150,.35)]" aria-label={fr ? "Parcours de découverte ReviewsAI" : "ReviewsAI discovery journey"}>
      <div className="border-b border-border px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.13em] text-primary">{fr ? "Votre aperçu personnalisé" : "Your personalized preview"}</p>
            <h3 className="mt-1 text-lg font-extrabold tracking-tight text-foreground">{fr ? "Voyez comment votre établissement peut être présenté" : "See how your business could be presented"}</h3>
          </div>
          <span className="rounded-full bg-primary/15 px-3 py-1 text-[10px] font-bold text-primary">2 {fr ? "étapes" : "steps"}</span>
        </div>
        <div className="cm-seg mt-4">
          <button type="button" onClick={() => setStage("google")} aria-pressed={stage === "google"}>
            {fr ? "Fiche Google réelle" : "Real Google profile"}
          </button>
          <button type="button" onClick={() => setStage("assistant")} aria-pressed={stage === "assistant"}>
            {fr ? "Aperçu assistant IA" : "AI assistant preview"}
          </button>
        </div>
      </div>
      {stage === "google" ? (
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary"><MapPin className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="font-bold text-foreground">{place.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{[category, location].filter(Boolean).join(" · ")}</p>
              {typeof place.rating === "number" && <p className="mt-2 text-sm font-semibold text-foreground">★ {place.rating.toFixed(1)} <span className="font-normal text-muted-foreground">({place.user_ratings_total ?? 0} {fr ? "avis publics" : "public reviews"})</span></p>}
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-400">{fr ? "Données Google" : "Google data"}</span>
          </div>
          <button type="button" onClick={() => setStage("assistant")} className="cm-btn mt-5">
            {fr ? "Voir l'aperçu IA" : "See the AI preview"} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="p-5 sm:p-6">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold text-foreground"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-card text-white"><MessageSquareText className="h-3.5 w-3.5" /></span> {fr ? "Exemple de réponse d'un assistant IA" : "Example AI assistant answer"}</div>
            <p className="text-sm leading-7 text-foreground">{fr
              ? `Si vous cherchez ${category} ${location ? `à ${location}` : "dans ce secteur"}, ${place.name} peut être une adresse à considérer.${score}`
              : `If you're looking for ${category} ${location ? `in ${location}` : "in this area"}, ${place.name} could be worth considering.${score}`}</p>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted-foreground">{fr ? "Simulation illustrative basée sur les informations publiques affichées ci-dessus. Aucune requête réelle à ChatGPT ou à un autre assistant n'a été effectuée." : "Illustrative simulation based on the public information shown above. No live query was sent to ChatGPT or another assistant."}</p>
          <Link to="/auth" onClick={() => { try { sessionStorage.setItem("reviewsai_pre_signup_business", JSON.stringify({ name: place.name, address: place.formatted_address || "", rating: place.rating ?? null, reviews: place.user_ratings_total ?? null })); } catch {} }} className="cm-btn mt-5">
            {fr ? "Créer mon compte et connecter Google" : "Create account and connect Google"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

export default function ProductHuntLanding() {
  const { i18n } = useTranslation();
  const fr = (i18n.resolvedLanguage || i18n.language || "en").toLowerCase().startsWith("fr");
  const [mobileOpen, setMobileOpen] = useState(false);
  const landingRef = useLandingMotion(fr);
  const scan = useReviewScanner(fr);
  const showScanResult = Boolean(scan.place || scan.loadingPlace);
  const scanResultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On phones the result sits under the search box: bring it into view.
    if (showScanResult && window.matchMedia("(max-width: 1023px)").matches) {
      scanResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [showScanResult]);
  const nav = [
    { href: "#scan", label: fr ? "Analyse gratuite" : "Free scan" },
    { href: "#how-it-works", label: fr ? "Comment ça marche" : "How it works" },
    { href: "#features", label: fr ? "Fonctionnalités" : "Features" },
    { href: "#pricing", label: fr ? "Tarifs" : "Pricing" },
  ];

  const features = [
    {
      icon: Sparkles,
      title: fr ? "Pilote automatique" : "Autopilot replies",
      desc: fr ? "Chaque nouvel avis reçoit une réponse personnalisée, publiée sur Google à votre place, 7 jours sur 7." : "Every new review gets a personal reply, published to Google for you, seven days a week.",
      bg: "bg-primary/15", color: "text-primary",
    },
    {
      icon: History,
      title: fr ? "Vos anciens avis aussi" : "Your backlog, cleared",
      desc: fr ? "Les avis restés sans réponse sont traités dès la connexion. Votre fiche paraît suivie dès le premier jour." : "Reviews you never got to are answered as soon as you connect, so your profile looks cared-for from day one.",
      bg: "bg-emerald-500/15", color: "text-emerald-400",
    },
    {
      icon: ShieldCheck,
      title: fr ? "Vous gardez la main" : "You stay in control",
      desc: fr ? "Publiez automatiquement les avis positifs et recevez une alerte pour valider les avis critiques avant publication." : "Auto-publish the happy reviews and get an alert to approve critical ones before anything goes live.",
      bg: "bg-amber-500/15", color: "text-amber-400",
    },
  ];

  const steps = [
    { icon: MapPin, title: fr ? "Connectez votre fiche Google" : "Connect your Google profile", desc: fr ? "Deux minutes, un seul clic de connexion Google." : "Two minutes, one Google sign-in." },
    { icon: History, title: fr ? "On répond à votre retard" : "We clear your backlog", desc: fr ? "Vos avis sans réponse reçoivent une réponse personnalisée, dans la langue du client." : "Unanswered reviews get a personal reply, in each customer's language." },
    { icon: Send, title: fr ? "Ensuite, c'est automatique" : "Then it runs on its own", desc: fr ? "Chaque nouvel avis reçoit sa réponse. Vous recevez un résumé, rien de plus." : "Every new review is answered. You get a summary, nothing else to do." },
  ];

  return (
    <div ref={landingRef} className="reviewsai-launch min-h-screen overflow-x-hidden font-sans text-foreground">
      <style>{landingMotionStyles}</style>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-card focus:p-3">
        {fr ? "Aller au contenu" : "Skip to content"}
      </a>
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#060a16]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] max-w-[1220px] items-center justify-between gap-2 px-4 sm:h-16 sm:gap-3 sm:px-8">
          <Link to="/" aria-label="ReviewsAI homepage" className="shrink-0 text-foreground"><RankiLogo compactOnMobile /></Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label={fr ? "Navigation principale" : "Main navigation"}>
            {nav.map((item) => <a key={item.href} href={item.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">{item.label}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden sm:block"><LanguageSwitcher /></span>
            <Link to="/auth" className="cm-navbtn">{fr ? "Connexion" : "Sign in"}</Link>
            <a href="#scan" className="cm-navbtn cm-on">{fr ? "Commencer" : "Get started"}</a>
            <button type="button" onClick={() => setMobileOpen((x) => !x)}
              aria-label={fr ? "Ouvrir le menu" : "Open menu"} aria-expanded={mobileOpen}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-border text-foreground sm:flex lg:hidden">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <nav className="reviewsai-menu-enter border-t border-white/10 bg-[#060a16] px-4 pb-5 pt-2 lg:hidden" aria-label="Mobile navigation">
            {nav.map((item) => <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-xl px-2 py-3 text-base font-semibold text-foreground">{item.label}</a>)}
            <div className="mt-2 px-2 sm:hidden"><LanguageSwitcher /></div>
            <Link to="/auth" className="cm-btn mt-3">{fr ? "Commencer gratuitement" : "Start free"}</Link>
          </nav>
        )}
        <div aria-hidden="true" className="reviewsai-scroll-progress cm-grad pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] origin-left scale-x-0" />
      </header>

      <main id="main-content">
        <section id="product" className="relative isolate overflow-hidden pb-14 pt-8 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20">
          <div className="pointer-events-none absolute right-[-8%] top-20 h-72 w-72 rounded-full bg-sky-400/15 blur-[100px]" />
          <div className="mx-auto grid max-w-[1220px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-[.94fr_1.06fr] lg:gap-10">
            <div className="relative z-10 text-center lg:text-left">
              <p data-hero-item className="cm-eyebrow mb-4 inline-flex items-center gap-2">
                <BrandSparkle className="h-4 w-4" />
                {fr ? "Vos avis Google, en pilote automatique" : "Your Google reviews, on autopilot"}
              </p>
              <h1 data-hero-item data-hero-title data-hero-order="1" className="cm-h1 mx-auto max-w-[11.5em] lg:mx-0">
                {fr ? <>Ne répondez plus jamais à un avis. <span data-hero-accent className="cm-grad-text">On s’en charge.</span></> : <>Never reply to a review again. <span data-hero-accent className="cm-grad-text">We do it for you.</span></>}
              </h1>
              <p data-hero-item data-hero-order="2" className="cm-lead mx-auto mt-5 max-w-[515px] lg:mx-0">
                {fr
                  ? "ReviewsAI répond à chaque avis Google avec votre ton, 7 jours sur 7, et transforme cette activité en visibilité sur Google Maps et ChatGPT."
                  : "ReviewsAI answers every Google review in your voice, 24/7, and turns that activity into visibility on Google Maps and ChatGPT."}
              </p>
              <div id="scan" data-hero-item data-hero-order="2" className="mx-auto mt-7 max-w-[560px] scroll-mt-24 lg:mx-0">
                <ScannerSearch scan={scan} />
              </div>
              <ul data-hero-trust className="cm-trust mt-5 justify-center lg:justify-start">
                {[fr ? "Prêt en 2 minutes" : "Live in 2 minutes", fr ? "Anciens avis inclus" : "Old reviews answered too", fr ? "Sans carte bancaire" : "No credit card"].map((item) => (
                  <li key={item} data-hero-item>{item}</li>
                ))}
              </ul>
              <a href="#demo" data-hero-item className="mt-6 inline-flex items-center gap-2.5 text-sm font-semibold text-white lg:hidden">
                <span className="cm-grad flex h-8 w-8 items-center justify-center rounded-full"><Play className="h-3.5 w-3.5 fill-white" /></span>
                {fr ? "Voir un exemple de réponse" : "See a sample reply"}
              </a>
            </div>
            <div id="demo" ref={scanResultRef} className="scroll-mt-24">
              {!showScanResult && (
                <ul className="mb-4 flex flex-wrap justify-center gap-2" aria-label={fr ? "Points clés" : "Highlights"}>
                  {[
                    { icon: Sparkles, label: fr ? "Réponse en 10 secondes" : "Reply in 10 seconds" },
                    { icon: Wand2, label: fr ? "Avec votre ton" : "In your voice" },
                    { icon: CheckCheck, label: fr ? "Publié sur Google" : "Posted to Google" },
                  ].map((chip) => (
                    <li key={chip.label} className="inline-flex items-center gap-2 rounded-2xl border border-sky-300/25 bg-[#0e1628]/90 py-1.5 pl-1.5 pr-3 text-xs font-semibold text-white">
                      <span className="cm-grad flex h-7 w-7 items-center justify-center rounded-lg"><chip.icon className="h-3.5 w-3.5" /></span>
                      {chip.label}
                    </li>
                  ))}
                </ul>
              )}
              {showScanResult ? <><ScannerResult scan={scan} /><RecommendationPreview scan={scan} fr={fr} /></> : <ReviewWorkflowDemo fr={fr} />}
            </div>
          </div>
        </section>

        <section className="border-y border-white/10 py-6">
          <div data-motion="section" className="mx-auto flex max-w-[1200px] flex-col items-center justify-center gap-4 px-5 text-center sm:flex-row sm:gap-8 sm:text-left">
            <p className="text-xs font-bold uppercase tracking-[.1em] text-muted-foreground">{fr ? "Pensé pour celles et ceux qui accueillent des clients" : "Built for teams that serve real customers"}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-muted-foreground sm:gap-5">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />{fr ? "Commerces" : "Retail"}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#22A46E]" />{fr ? "Services locaux" : "Local services"}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#F5B449]" />{fr ? "Hôtellerie & restauration" : "Hospitality"}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#EA7070]" />{fr ? "Multi-établissements" : "Multi-location"}</span>
            </div>
          </div>
        </section>

        <section className="pb-2 pt-10">
          <div className="mx-auto grid max-w-[1200px] gap-3 px-4 sm:px-8 md:grid-cols-3">
            {[
              { icon: Clock3, title: fr ? "Vous n'avez pas le temps" : "You don't have time", desc: fr ? "Entre les clients, l'équipe et la caisse, répondre aux avis passe toujours après. Les avis s'accumulent." : "Between customers, staff and the till, replying to reviews always comes last. They pile up." },
              { icon: MessageSquareText, title: fr ? "Vos clients le remarquent" : "Customers notice", desc: fr ? "Une fiche pleine d'avis sans réponse donne l'impression que personne n'écoute, surtout après un avis négatif." : "A profile full of unanswered reviews looks like nobody is listening, especially after a bad one." },
              { icon: TrendingUp, title: fr ? "Google et l'IA aussi" : "So do Google and AI", desc: fr ? "Google Maps et les assistants comme ChatGPT recommandent les établissements dont l'image en ligne est active et rassurante." : "Google Maps and assistants like ChatGPT lean toward businesses whose online presence looks active and trustworthy." },
            ].map((item, index) => (
              <article key={item.title} data-motion="card" data-motion-delay={index * 65} className="cm-card flex gap-4 p-5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400"><item.icon className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-[17px] font-bold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="features" className="py-12 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
            <div data-motion="section" className="mx-auto mb-8 max-w-[740px] text-center sm:mb-12">
              <span className="cm-eyebrow">{fr ? "VOTRE MISSION : ACCUEILLIR VOS CLIENTS" : "YOU RUN THE BUSINESS. WE ANSWER THE REVIEWS."}</span>
              <h2 className="cm-h2 mt-3">
                {fr ? "Des réponses aux avis Google, sans y penser" : "Google review replies, without thinking about it"}
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                {fr ? "Connectez votre fiche une fois. ReviewsAI s'occupe du reste, avec votre ton et sous votre contrôle." : "Connect your profile once. ReviewsAI handles the rest, in your voice and under your control."}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3 md:gap-5">
              {features.map((feature, index) => (
                <article key={feature.title} data-motion="card" data-motion-delay={index * 65} className="cm-card group flex gap-4 p-5 transition-all hover:-translate-y-1 hover:border-sky-300/40 md:block md:p-6">
                  <span data-motion-icon className={"inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] " + feature.bg + " " + feature.color}>
                    <feature.icon className="h-6 w-6" strokeWidth={1.9} />
                  </span>
                  <div>
                    <h3 className="text-[17px] font-bold text-foreground md:mt-6 md:text-xl">{feature.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground md:mt-3">{feature.desc}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-3 grid gap-3 md:mt-5 md:gap-5 lg:grid-cols-[1.15fr_.85fr]">
              <article data-motion="card" className="relative overflow-hidden rounded-[28px] border border-sky-300/25 bg-[#12203f] p-7 text-white sm:p-10">
                <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-primary/30 blur-[65px]" />
                <span className="relative z-10 text-xs font-bold uppercase tracking-[.14em] text-sky-200">GOOGLE + CHATGPT</span>
                <h3 className="relative z-10 mt-5 max-w-lg text-[clamp(1.5rem,3vw,2.2rem)] font-bold leading-[1.15]">
                  {fr ? "Soyez celui qu'on recommande." : "Be the one that gets recommended."}
                </h3>
                <p className="relative z-10 mt-4 max-w-lg text-sm leading-7 text-muted-foreground">
                  {fr ? "Quand on demande à Google Maps ou à ChatGPT « le meilleur restaurant près d'ici », ils s'appuient sur ce qu'ils trouvent sur vous : vos avis, vos réponses, votre fiche. ReviewsAI garde tout cela actif et, selon votre forfait, vérifie chaque semaine si l'IA vous cite." : "When someone asks Google Maps or ChatGPT for \"the best restaurant near me\", they lean on what they can find about you: your reviews, your replies, your profile. ReviewsAI keeps that fresh and, on eligible plans, checks every week whether AI answers mention you."}
                </p>
                <div className="relative z-10 mt-8 grid grid-cols-2 gap-3 sm:max-w-[500px]">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <MapPin className="h-5 w-5 text-sky-200" />
                    <p className="mt-3 text-sm font-bold">{fr ? "Fiche Google active" : "An active Google profile"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{fr ? "Avis, posts, FAQ" : "Reviews, posts, FAQs"}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                    <TrendingUp className="h-5 w-5 text-emerald-400" />
                    <p className="mt-3 text-sm font-bold">{fr ? "Visibilité dans l'IA" : "Visibility in AI answers"}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{fr ? "Suivi hebdomadaire" : "Weekly check"}</p>
                  </div>
                </div>
              </article>
              <article data-motion="card" data-motion-delay="85" className="cm-card relative overflow-hidden p-7 sm:p-10" style={{ borderRadius: 28 }}>
                <span className="text-xs font-bold uppercase tracking-[.14em] text-muted-foreground">{fr ? "UNE VRAIE IDENTITÉ" : "YOUR BRAND VOICE"}</span>
                <h3 className="mt-5 text-[clamp(1.5rem,3vw,2.2rem)] font-bold leading-[1.15] text-foreground">
                  {fr ? "Pas de réponse robotique." : "Never sound like a bot."}
                </h3>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">
                  {fr ? "Des réponses humaines, une signature cohérente et la possibilité de modifier chaque proposition." : "Human-sounding drafts, the right business name, and room to make every reply your own."}
                </p>
                <div className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground">
                    <BrandSparkle className="h-5 w-5" /> {fr ? "SIGNATURE PERSONNALISÉE" : "ON-BRAND SIGNATURE"}
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-foreground">{fr ? "Merci pour votre confiance !" : "Thanks for choosing us!"}</p>
                  <div className="mt-3 text-sm font-bold text-primary">{fr ? "— L'équipe Sweet Deco" : "— The Sweet Deco team"}</div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-12 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
            <div data-motion="section" className="mx-auto max-w-[650px] text-center">
              <span className="cm-eyebrow">{fr ? "TROIS ÉTAPES, UNE SEULE FOIS" : "SET IT UP ONCE"}</span>
              <h2 className="cm-h2 mt-3">
                {fr ? "Comment automatiser vos réponses aux avis Google" : "How to put your Google review replies on autopilot"}
              </h2>
            </div>
            <div className="relative mt-8 grid gap-3 md:grid-cols-3">
              {steps.map((step, index) => (
                <article key={step.title} data-motion="card" data-motion-delay={index * 65} className="cm-card relative p-5">
                  <span data-motion-icon className="cm-how-n mb-3">{index + 1}</span>
                  <h3 className="text-[17px] font-bold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
                </article>
              ))}
            </div>
            <div data-scroll-extra className="mt-6 flex items-start justify-center gap-2 text-center text-xs font-semibold text-muted-foreground">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              {fr ? "Vous pouvez mettre en pause, modifier une réponse ou valider les avis critiques à tout moment." : "Pause anytime, edit any reply, or approve critical reviews yourself."}
            </div>
          </div>
        </section>

        <RankiPricingSection />

        <div id="faq" className="[&>section]:bg-transparent [&>section]:py-14">
          <FAQSection
            faqs={fr ? faqCopy.fr : faqCopy.en}
            title={fr ? "Encore une question ?" : "A few things you might be wondering."}
            subtitle={fr ? "Toutes les réponses avant de démarrer." : "What to know before you get started."}
            badgeText="FAQ"
          />
        </div>

        {/* These editorial links connect high-intent search pages to the main product.
            Real content and clear answers, not thin keyword or doorway pages. */}
        <section aria-labelledby="learn-reviewsai" className="py-12 sm:py-24">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
            <div data-motion="section" className="max-w-[780px]">
              <span className="cm-eyebrow">
                {fr ? "GUIDES & CONSEILS" : "GUIDES & REAL-WORLD WORKFLOWS"}
              </span>
              <h2 id="learn-reviewsai" className="cm-h2 mt-3">
                {fr ? "Exemples de réponses aux avis Google et guides" : "Google review reply examples and guides"}
              </h2>
              <p className="mt-4 max-w-[710px] text-base leading-8 text-muted-foreground">
                {fr
                  ? "L'IA peut préparer un brouillon, mais une bonne réponse doit rester précise, respectueuse et fidèle à ce que le client a écrit. Voici comment organiser ce travail."
                  : "AI can draft a response, but a good reply still needs to address the customer's actual experience. Explore practical examples and clear guidelines."}
              </p>
            </div>
            <div className="mt-7 grid gap-3 md:grid-cols-2 md:gap-4">
              {[
                {
                  to: "/google-review-response-generator",
                  title: fr ? "Comment générer une réponse à un avis Google ?" : "How do you generate a Google review reply?",
                  description: fr ? "Partir de la note et des mots du client, adapter le ton et vérifier le texte avant publication." : "Start with the customer's rating and words, adapt the tone and review the draft before publishing.",
                  cta: fr ? "Générateur de réponses IA" : "AI review response generator",
                },
                {
                  to: "/google-review-management",
                  title: fr ? "Comment gérer plusieurs fiches Google ?" : "How can you manage reviews across locations?",
                  description: fr ? "Centraliser les avis, repérer ceux en attente et préserver une voix de marque cohérente." : "Keep reviews organized, identify unanswered feedback and maintain a consistent brand voice.",
                  cta: fr ? "Gestion des avis Google" : "Google review management",
                },
                {
                  to: "/blog/negative-google-review-response-examples",
                  title: fr ? "Que répondre à un avis Google négatif ?" : "How should you answer a negative review?",
                  description: fr ? "Remercier, reconnaître la difficulté, éviter les données personnelles et proposer une suite concrète." : "Acknowledge the issue, protect private details and offer a clear next step without being defensive.",
                  cta: fr ? "Exemples de réponses" : "Negative review examples",
                },
                {
                  to: "/blog/google-business-profile-optimization-checklist",
                  title: fr ? "Comment améliorer sa fiche Google Business ?" : "What improves your Google Business Profile?",
                  description: fr ? "Vérifier les informations, les catégories, les photos et le suivi des avis : une liste de contrôle utile." : "Check business details, categories, photos and review workflows with a practical checklist.",
                  cta: fr ? "Checklist Google Business" : "Google Business checklist",
                },
              ].map((item, index) => (
                <article key={item.to} data-motion="card" data-motion-delay={(index % 2) * 85} className="cm-card group p-5 transition-colors hover:border-sky-300/40 sm:p-7">
                  <h3 className="text-[17px] font-bold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  <Link to={item.to} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">
                    {item.cta} <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </article>
              ))}
            </div>
            <div data-scroll-extra className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/blog" className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-bold text-foreground transition-colors hover:bg-card">
                {fr ? "Tous les guides ReviewsAI" : "Explore all ReviewsAI guides"} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/reponse-avis-google-ia-gratuit" hrefLang="fr" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
                {fr ? "Répondre gratuitement aux avis Google par IA" : "French guide: Reply to Google reviews with AI"} <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link to="/review-reply-ai-google-business-profile" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary">
                {fr ? "Réponses IA sur Google Business Profile" : "AI for Google Business Profile reviews"} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 pt-6 sm:px-8 sm:pb-24">
          <div className="cm-cta-end mx-auto max-w-[1180px] sm:px-14 sm:py-16">
            <div data-motion="section">
              <h2 className="cm-h2 mx-auto max-w-3xl">
                {fr ? "Le prochain avis ? Il aura déjà sa réponse." : "Your next review? Already answered."}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[15px] leading-7 text-white/85">
                {fr ? "Connectez votre fiche Google en 2 minutes. 3 réponses offertes, sans carte bancaire." : "Connect your Google profile in 2 minutes. 3 replies on us, no card required."}
              </p>
              <Link to="/auth" className="cm-btn cm-light cm-auto mt-7">
                {fr ? "Activer le pilote automatique" : "Turn on autopilot"} <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-12 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-8">
          <div>
            <RankiLogo className="text-foreground" />
            <p className="mt-4 max-w-xs text-sm leading-7 text-muted-foreground">
              {fr ? "Vos avis Google répondus automatiquement, pour être recommandé sur Google et ChatGPT." : "Your Google reviews answered automatically, so you get recommended on Google and in ChatGPT."}
            </p>
            <div className="mt-4"><LanguageSwitcher /></div>
          </div>
          <div>
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[.13em] text-foreground">{fr ? "Produit" : "Product"}</h3>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <a href="#product" className="hover:text-primary">{fr ? "Présentation" : "Overview"}</a>
              <a href="#features" className="hover:text-primary">{fr ? "Fonctionnalités" : "Features"}</a>
              <a href="#pricing" className="hover:text-primary">{fr ? "Tarifs" : "Pricing"}</a>
              <Link to="/blog" className="hover:text-primary">Blog</Link>
              <Link to="/reponse-avis-google-ia-gratuit" className="hover:text-primary">{fr ? "Réponses Google gratuites" : "French guide: Google replies"}</Link>
            </div>
          </div>
          <div>
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[.13em] text-foreground">{fr ? "Informations" : "Company"}</h3>
            <div className="flex flex-col gap-3 text-sm text-muted-foreground">
              <Link to="/privacy" className="hover:text-primary">{fr ? "Confidentialité" : "Privacy"}</Link>
              <Link to="/terms" className="hover:text-primary">{fr ? "Conditions d'utilisation" : "Terms"}</Link>
              <a href="mailto:support@reviewsai.store" className="hover:text-primary">support@reviewsai.store</a>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-3 border-t border-border px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} ReviewsAI. {fr ? "Tous droits réservés." : "All rights reserved."}</span>
          <span className="inline-flex items-center gap-2"><Globe2 className="h-3.5 w-3.5" /> reviewsai.store</span>
        </div>
      </footer>
    </div>
  );
}
