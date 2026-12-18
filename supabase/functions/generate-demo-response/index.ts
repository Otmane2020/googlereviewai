import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { callOpenRouterWithFallback } from "../_shared/openrouter.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { activePlanTier } from "../_shared/plan-access.ts";
import { defaultReviewSignature, ensureReviewSignature } from "../_shared/review-signature.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token || token === authHeader) {
      return new Response(JSON.stringify({ error: "Sign in and choose a paid plan to generate AI replies.", code: "PAYMENT_REQUIRED" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized", code: "AUTH_REQUIRED" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: profile, error: profileError } = await supabase.from("profiles")
      .select("plan_name, subscription_status, current_period_end, trial_end, credits")
      .eq("id", authData.user.id).maybeSingle();
    if (profileError || !profile) throw new Error("User profile not found");
    const tier = activePlanTier(profile);
    const creditStatus = (profile.subscription_status || "").toLowerCase();
    const paidCreditPack = !profile.plan_name
      && !["trial", "trialing", "cancelled", "canceled", "trial_expired"].includes(creditStatus)
      && Number(profile.credits || 0) > 0;
    if (tier === "free" && !paidCreditPack) {
      return new Response(JSON.stringify({ error: "An active subscription, valid trial or purchased credit pack is required.", code: "PAYMENT_REQUIRED", upgrade_required: true }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { review, businessName, language } = await req.json();
    const lang = typeof language === "string" && language.toLowerCase().startsWith("en") ? "en" : "fr";
    
    if (!review || !businessName) {
      throw new Error("review and businessName are required");
    }

    const openrouterKey = Deno.env.get("OPENROUTER_API_KEY");
    if (!openrouterKey) {
      throw new Error("OPENROUTER_API_KEY not configured");
    }

    const signature = defaultReviewSignature(businessName, lang);
    const systemPrompt = lang === "en" ? `You write professional replies to Google reviews for "${businessName}".

Rules:
- Short reply (2-3 sentences max)
- Professional and warm tone
- Always thank the customer
- Positive review: acknowledge what they liked
- Critical review: apologize and offer to make it right
- Never invent details
- Reply in the language of the review
- End with EXACTLY this signature: "${signature}". Do not add a business category or description to the signature.` : `Tu es un assistant qui génère des réponses professionnelles aux avis Google pour "${businessName}".

Règles:
- Réponse courte (2-3 phrases max)
- Ton professionnel et chaleureux
- Remercie toujours le client
- Si avis positif: valorise le feedback
- Si avis négatif: excuse-toi et propose de résoudre
- N'invente jamais de détails
- Termine par EXACTEMENT cette signature : "${signature}". N'ajoute ni catégorie commerciale ni description de la fiche Google à la signature.`;

    const userPrompt = lang === "en" ? `Write a reply to this review:
Rating: ${review.rating}/5 stars
Author: ${review.author_name}
Comment: ${review.text || "(No comment)"}` : `Génère une réponse pour cet avis:
Note: ${review.rating}/5 étoiles
Auteur: ${review.author_name}
Commentaire: ${review.text || "(Aucun commentaire)"}`;

    console.log(`[generate-demo-response] Generating for ${businessName}, rating: ${review.rating}`);

    const aiResponse = (await callOpenRouterWithFallback({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 300,
      temperature: 0.7,
      apiKey: openrouterKey,
    })).trim();

    if (!aiResponse) {
      throw new Error("No response generated");
    }

    const signedResponse = ensureReviewSignature(aiResponse, signature);
    if (tier !== "pro" && tier !== "business") {
      const { data: remaining, error: debitError } = await supabase.rpc("consume_demo_ai_credit", { p_user_id: authData.user.id });
      if (debitError) throw debitError;
      if (typeof remaining !== "number" || remaining < 0) {
        return new Response(JSON.stringify({ error: "Your paid AI credits are exhausted. Choose a plan or purchase credits.", code: "UPGRADE_REQUIRED", upgrade_required: true }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    console.log(`[generate-demo-response] Generated response: ${signedResponse.substring(0, 50)}...`);

    return new Response(
      JSON.stringify({ response: signedResponse }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[generate-demo-response] Error:", message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
