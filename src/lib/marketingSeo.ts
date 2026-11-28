/** Public marketing SEO: one canonical brand, one production domain.
 * Metadata is emitted server-side by TanStack route.head, not only by React Helmet. */
export const REVIEWSAI_ORIGIN = "https://reviewsai.store";
export const homeSeo = {
  title: "Auto-Reply to Google Reviews with AI | ReviewsAI",
  description: "ReviewsAI answers every Google review for you, in your brand voice, 24/7, including old unanswered ones. Stay visible on Google Maps and in ChatGPT. Free scan, no card.",
  canonical: REVIEWSAI_ORIGIN + "/",
  image: REVIEWSAI_ORIGIN + "/og-image.png",
};

export const softwareIdentity = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": REVIEWSAI_ORIGIN + "/#organization",
      name: "ReviewsAI",
      alternateName: "Reviews AI",
      url: REVIEWSAI_ORIGIN + "/",
      logo: {
        "@type": "ImageObject",
        url: REVIEWSAI_ORIGIN + "/icon-512x512.png",
      },
      email: "support@reviewsai.store",
      description: "Independent software that replies to Google reviews automatically for busy local businesses and keeps them visible on Google and in AI assistants such as ChatGPT.",
    },
    {
      "@type": "WebSite",
      "@id": REVIEWSAI_ORIGIN + "/#website",
      name: "ReviewsAI",
      url: REVIEWSAI_ORIGIN + "/",
      inLanguage: ["en", "fr"],
      description: homeSeo.description,
      publisher: { "@id": REVIEWSAI_ORIGIN + "/#organization" },
    },
    {
      "@type": "SoftwareApplication",
      "@id": REVIEWSAI_ORIGIN + "/#software",
      name: "ReviewsAI",
      description: homeSeo.description,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Reputation Management Software",
      operatingSystem: "Web",
      inLanguage: ["en", "fr"],
      url: REVIEWSAI_ORIGIN + "/",
      image: homeSeo.image,
      isAccessibleForFree: true,
      publisher: { "@id": REVIEWSAI_ORIGIN + "/#organization" },
      offers: {
        "@type": "Offer",
        url: REVIEWSAI_ORIGIN + "/",
        price: "0",
        priceCurrency: "EUR",
        description: "3 complimentary AI review reply credits, no card required; paid plans available.",
        availability: "https://schema.org/InStock",
      },
      featureList: [
        "Automatic replies to new Google reviews (autopilot)",
        "Replies to old unanswered Google reviews",
        "Approval step for critical reviews before publishing",
        "Google review notifications",
        "Weekly AI-answer visibility check on eligible plans",
        "Multi-location review workflows on eligible plans",
        "Custom business voice and signature",
        "Google Business Profile and local SEO/GEO features on eligible plans",
      ],
      potentialAction: {
        "@type": "RegisterAction",
        target: REVIEWSAI_ORIGIN + "/auth",
        name: "Try three AI review replies for free",
      },
    },
  ],
};

/** Escape JSON-LD for safe inline script content. */
export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
