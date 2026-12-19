import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { TRIAL_DAYS, checkoutTrialData, isBlockingSubscription, trialAlreadyUsed } from "../_shared/subscription-trial.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Keep this legacy embedded endpoint aligned with the paid catalog used by create-checkout.
const PRICE_IDS: Record<string, string> = {
  ranki_starter_monthly: "price_1TjxSJEfti9t9nN9XgMVswCh",
  ranki_starter_yearly: "price_1TjxSJEfti9t9nN91VDBOxZX",
  ranki_pro_monthly: "price_1TjxSKEfti9t9nN9HAzRfqz8",
  ranki_pro_yearly: "price_1TjxSKEfti9t9nN9iv48DJvm",
  ranki_business_monthly: "price_1TjxSLEfti9t9nN9DqcufGNo",
  ranki_business_yearly: "price_1TjxSLEfti9t9nN9GrF6F0Pw",
  ranki_starter_monthly_usd: "price_1UQtGKEfti9t9nN9XyTCtHYK",
  ranki_starter_yearly_usd: "price_1UQtGMEfti9t9nN973J7Avoy",
  ranki_pro_monthly_usd: "price_1UQtGUEfti9t9nN9Fsfqwlfj",
  ranki_pro_yearly_usd: "price_1UQtGWEfti9t9nN9QNQxVIYI",
  ranki_business_monthly_usd: "price_1UQtGZEfti9t9nN9143Lii65",
  ranki_business_yearly_usd: "price_1UQtGbEfti9t9nN9cNGQpdnJ",
  // Legacy client aliases resolve to the current EUR catalog.
  starter_monthly: "price_1TjxSJEfti9t9nN9XgMVswCh",
  starter_yearly: "price_1TjxSJEfti9t9nN91VDBOxZX",
  pro_monthly: "price_1TjxSKEfti9t9nN9HAzRfqz8",
  pro_yearly: "price_1TjxSKEfti9t9nN9iv48DJvm",
  business_monthly: "price_1TjxSLEfti9t9nN9DqcufGNo",
  business_yearly: "price_1TjxSLEfti9t9nN9GrF6F0Pw",
  aeo_monthly: "price_1SsBcUEfti9t9nN9aqWMiw7Y",
  aeo_yearly: "price_1SsBcVEfti9t9nN9oFgHq9x8",
  seo_monthly: "price_1SrHtIEfti9t9nN9qfdPvSY5",
  seo_yearly: "price_1SrHtSEfti9t9nN9rXMfteyT",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY")?.trim() || "";
    if (!/^(sk|rk)_(test|live)_/.test(stripeKey)) {
      return new Response(JSON.stringify({ error: "Stripe payments are not configured.", code: "STRIPE_NOT_CONFIGURED" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return new Response(JSON.stringify({ error: "Sign in to continue.", code: "AUTH_REQUIRED" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_ANON_KEY") || "");
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user?.id || !user.email) {
      return new Response(JSON.stringify({ error: "Your session has expired. Sign in again.", code: "AUTH_EXPIRED" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const priceKey = typeof body?.priceKey === "string" ? body.priceKey : "";
    const priceId = PRICE_IDS[priceKey];
    if (!priceId) {
      return new Response(JSON.stringify({ error: "Invalid paid plan.", code: "INVALID_PRICE_KEY" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const originHeader = req.headers.get("origin") || "https://reviewsai.store";
    let origin = "https://reviewsai.store";
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol === "https:" && (
        parsed.hostname === "reviewsai.store" ||
        parsed.hostname === "www.reviewsai.store" ||
        parsed.hostname === "starlinko.lovable.app" ||
        parsed.hostname.endsWith(".lovable.app")
      )) origin = parsed.origin;
    } catch { /* use trusted production origin */ }

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const targetCurrency = (await stripe.prices.retrieve(priceId)).currency;
    let customerId: string | undefined;
    let usedTrial = false;

    for await (const candidate of stripe.customers.list({ email: user.email, limit: 100 })) {
      const owned = !candidate.metadata?.supabase_user_id || candidate.metadata.supabase_user_id === user.id;
      const currencies = new Set<string>();
      for await (const subscription of stripe.subscriptions.list({ customer: candidate.id, status: "all", limit: 100 })) {
        usedTrial ||= trialAlreadyUsed(subscription);
        currencies.add(subscription.currency);
        if (owned && isBlockingSubscription(subscription.status)) {
          return new Response(JSON.stringify({ error: "An existing subscription must be managed through Stripe Billing.", code: "SUBSCRIPTION_EXISTS" }), {
            status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
      const declaredCurrency = candidate.metadata?.currency;
      if (owned && !customerId && (!declaredCurrency || declaredCurrency === targetCurrency) &&
          (currencies.size === 0 || currencies.has(targetCurrency))) {
        customerId = candidate.id;
        if (!candidate.metadata?.supabase_user_id) {
          await stripe.customers.update(candidate.id, { metadata: { supabase_user_id: user.id } });
        }
      }
    }
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email, metadata: { supabase_user_id: user.id, currency: targetCurrency },
      });
      customerId = customer.id;
    }
    {
      const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "");
      const { data: priorTrial, error: historyError } = await admin.from("stripe_subscription_credit_grants").select("grant_key").eq("user_id", user.id).eq("trial_grant", true).limit(1);
      if (historyError) throw new Error("Unable to verify trial eligibility. Please try again.");
      usedTrial ||= Boolean(priorTrial?.length);
    }
    const eligibleForTrial = !usedTrial;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "subscription",
      ui_mode: "embedded",
      locale: req.headers.get("accept-language")?.toLowerCase().startsWith("fr") ? "fr" : "en",
      return_url: `${origin}/payment-success?source=onboarding&session_id={CHECKOUT_SESSION_ID}`,
      allow_promotion_codes: true,
      metadata: { supabase_user_id: user.id, price_key: priceKey },
      payment_method_collection: "always",
      subscription_data: checkoutTrialData(eligibleForTrial, user.id),
    });

    if (!session.client_secret) throw new Error("Stripe did not return an embedded checkout client secret.");
    return new Response(JSON.stringify({ clientSecret: session.client_secret, sessionId: session.id, trialDays: eligibleForTrial ? TRIAL_DAYS : 0 }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[create-embedded-checkout] Stripe checkout failed:", message);
    return new Response(JSON.stringify({ error: "Unable to start secure Stripe checkout.", code: "STRIPE_CHECKOUT_FAILED" }), {
      status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
