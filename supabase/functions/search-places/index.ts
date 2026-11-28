import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // GET ?photo=<photo_reference>: stream a Google place photo without exposing the API key.
  if (req.method === "GET") {
    const ref = new URL(req.url).searchParams.get("photo") || "";
    const key = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!key || !/^[A-Za-z0-9_-]{20,1200}$/.test(ref)) {
      return new Response("Not found", { status: 404, headers: corsHeaders });
    }
    const photo = await fetch(`https://maps.googleapis.com/maps/api/place/photo?maxwidth=1200&photo_reference=${ref}&key=${key}`);
    if (!photo.ok || !photo.body) return new Response("Not found", { status: 404, headers: corsHeaders });
    return new Response(photo.body, {
      headers: {
        ...corsHeaders,
        "Content-Type": photo.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=604800",
      },
    });
  }

  try {
    const { query, action, placeId, city, type, language } = await req.json();
    // Optional UI language for Google results; French remains the default for existing callers.
    const lang = typeof language === "string" && /^[a-z]{2}$/i.test(language) ? language.toLowerCase() : "fr";
    const apiKey = Deno.env.get("GOOGLE_PLACES_API_KEY");
    
    if (!apiKey) {
      throw new Error("GOOGLE_PLACES_API_KEY not configured");
    }

    // Action: autocomplete - Search for places
    if (action === "autocomplete") {
      if (!query || query.length < 3) {
        return new Response(
          JSON.stringify({ predictions: [] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(query)}&types=establishment&key=${apiKey}&language=${lang}`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      console.log(`[search-places] Autocomplete for "${query}": ${data.predictions?.length || 0} results`);
      
      return new Response(
        JSON.stringify({ predictions: data.predictions || [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Action: details - Get place details with reviews
    if (action === "details") {
      if (!placeId) {
        throw new Error("placeId is required for details action");
      }

      const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,rating,user_ratings_total,reviews,photos,types,business_status,opening_hours&key=${apiKey}&language=${lang}&reviews_sort=newest`;
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.status !== "OK") {
        console.error(`[search-places] Details error:`, data);
        throw new Error(`Google Places API error: ${data.status}`);
      }

      console.log(`[search-places] Details for ${placeId}: ${data.result?.name}, ${data.result?.reviews?.length || 0} reviews`);
      
      // Photo URLs go through this function (GET ?photo=) so the API key never reaches the browser.
      // The client builds <functions URL>/search-places?photo=<ref>.
      const photoRefs: string[] = (data.result?.photos || [])
        .slice(0, 5)
        .map((photo: any) => photo?.photo_reference)
        .filter(Boolean);
      const photoUrl = null;
      const { photos: _rawPhotos, ...result } = data.result || {};

      return new Response(
        JSON.stringify({ 
          place: {
            ...result,
            photoUrl,
            photoRefs,
          }
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Action: nearby - Text search by type + city (restaurants Paris, hôtels Lyon...)
    if (action === "nearby") {
      const t = (type || "restaurant").toString();
      const c = (city || "").toString().trim();
      if (!c) {
        return new Response(
          JSON.stringify({ results: [] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const q = `${t} ${c}`;
      const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(q)}&key=${apiKey}&language=${lang}`;
      const response = await fetch(url);
      const data = await response.json();
      console.log(`[search-places] Nearby "${q}": ${data.results?.length || 0} results (${data.status})`);

      const results = (data.results || []).map((r: any) => ({
        place_id: r.place_id,
        name: r.name,
        formatted_address: r.formatted_address,
        rating: r.rating,
        user_ratings_total: r.user_ratings_total,
        business_status: r.business_status,
        types: r.types,
      }));

      return new Response(
        JSON.stringify({ results }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error(`Unknown action: ${action}`);

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[search-places] Error:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
