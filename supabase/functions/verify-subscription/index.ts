import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { hasSubscriptionAccess, isVerifiedTrial, subscriptionPeriod } from "../_shared/subscription-trial.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2023-10-16",
    });

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );
    
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user?.email) {
      return new Response(JSON.stringify({ valid: false, reason: "unauthorized" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    // Stripe is the source of truth; an eligible trial is not cancelled by verification.
    const validSubscriptions: Stripe.Subscription[] = [];
    let foundCustomer = false;
    let failedStatus: string | null = null;
    for await (const customer of stripe.customers.list({ email: user.email, limit: 100 })) {
      if (customer.metadata?.supabase_user_id && customer.metadata.supabase_user_id !== user.id) continue;
      foundCustomer = true;
      for await (const sub of stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 100 })) {
        if (hasSubscriptionAccess(sub)) validSubscriptions.push(sub);
        else if (["past_due", "unpaid", "paused", "incomplete"].includes(sub.status)) failedStatus = sub.status;
      }
    }
    const activeSubscription = validSubscriptions.sort((a, b) =>
      Number(b.status === "active") - Number(a.status === "active") || b.created - a.created
    )[0];

    if (!activeSubscription) {
      // Do not erase independent paid credit purchases or grant legacy trial access.
      const { data: profile } = await supabaseAdmin.from("profiles").select("plan_name").eq("id", user.id).maybeSingle();
      if (profile?.plan_name) {
        await supabaseAdmin.from("profiles").update({
          subscription_status: failedStatus || "canceled",
          trial_end: null,
        }).eq("id", user.id);
      }
      return new Response(JSON.stringify({
        valid: false, reason: foundCustomer ? "no_active_subscription" : "no_customer",
        message: "Aucun abonnement actif",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Subscription is valid - pick the highest tier item when multiple exist
    const planMapping: Record<string, { name: string; credits: number; maxBusinesses: number; tier: number; agencyPool?: number }> = {
      // Current EUR GoogleReviewAI Stripe prices — keep in sync with webhook.
      "price_1TjxSJEfti9t9nN9XgMVswCh": { name: "Starter", credits: 50, maxBusinesses: 1, tier: 1 },
      "price_1TjxSJEfti9t9nN91VDBOxZX": { name: "Starter Annuel", credits: 50, maxBusinesses: 1, tier: 1 },
      "price_1TjxSKEfti9t9nN9HAzRfqz8": { name: "Pro", credits: 300, maxBusinesses: 3, tier: 3 },
      "price_1TjxSKEfti9t9nN9iv48DJvm": { name: "Pro Annuel", credits: 300, maxBusinesses: 3, tier: 3 },
      "price_1TjxSLEfti9t9nN9DqcufGNo": { name: "Business", credits: 1000, maxBusinesses: 999, tier: 4 },
      "price_1TjxSLEfti9t9nN9GrF6F0Pw": { name: "Business Annuel", credits: 1000, maxBusinesses: 999, tier: 4 },
  // USD 2026 plans, same product entitlements
      "price_1UQtGKEfti9t9nN9XyTCtHYK": { name: "Starter", credits: 50, maxBusinesses: 1, tier: 1 },
      "price_1UQtGMEfti9t9nN973J7Avoy": { name: "Starter Annuel", credits: 50, maxBusinesses: 1, tier: 1 },
      "price_1UQtGUEfti9t9nN9Fsfqwlfj": { name: "Pro", credits: 300, maxBusinesses: 3, tier: 3 },
      "price_1UQtGWEfti9t9nN9QNQxVIYI": { name: "Pro Annuel", credits: 300, maxBusinesses: 3, tier: 3 },
      "price_1UQtGZEfti9t9nN9143Lii65": { name: "Business", credits: 1000, maxBusinesses: 999, tier: 4 },
      "price_1UQtGbEfti9t9nN9cNGQpdnJ": { name: "Business Annuel", credits: 1000, maxBusinesses: 999, tier: 4 },
      "price_1SrHtCEfti9t9nN9L8Fytsni": { name: "Starter", credits: 10, maxBusinesses: 1, tier: 1 },
      "price_1SrHtDEfti9t9nN96yIPGiOo": { name: "Pro", credits: 100, maxBusinesses: 3, tier: 3 },
      "price_1SrHtEEfti9t9nN9mq7MrV3G": { name: "Business", credits: 400, maxBusinesses: 999, tier: 4 },
      "price_1SrHtOEfti9t9nN9fG4lSroa": { name: "Starter Annuel", credits: 10, maxBusinesses: 1, tier: 1 },
      "price_1SrHtPEfti9t9nN9dnZ0sXpi": { name: "Pro Annuel", credits: 100, maxBusinesses: 3, tier: 3 },
      "price_1SrHtQEfti9t9nN9GKvr4NSt": { name: "Business Annuel", credits: 400, maxBusinesses: 999, tier: 4 },
      "price_1TSa8pEfti9t9nN9JHI4owg3": { name: "Quotidien", credits: 200, maxBusinesses: 3, tier: 2 },
      "price_1TU9QcEfti9t9nN9MwGBzftO": { name: "Quotidien", credits: 200, maxBusinesses: 3, tier: 2 },
      "price_1TTuIpEfti9t9nN9sy6pUNgU": { name: "Agence", credits: 0, maxBusinesses: 999, tier: 5, agencyPool: 1000 },
      "price_1SsBcUEfti9t9nN9aqWMiw7Y": { name: "Agence", credits: 0, maxBusinesses: 999, tier: 5, agencyPool: 1000 },
    };

    let priceId = activeSubscription.items.data[0]?.price.id;
    let planInfo = planMapping[priceId];
    for (const it of activeSubscription.items.data) {
      const c = planMapping[it.price.id];
      if (c && (!planInfo || c.tier > planInfo.tier)) { planInfo = c; priceId = it.price.id; }
    }
    if (!planInfo) {
      // Unknown price — don't overwrite an existing plan, just report status
      return new Response(JSON.stringify({
        valid: true, status: activeSubscription.status, plan: "unknown", priceId,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const isTrial = isVerifiedTrial(activeSubscription);
    const period = subscriptionPeriod(activeSubscription);
    const iso = (value: number | null | undefined) => value ? new Date(value * 1000).toISOString() : null;
    const updatePayload: Record<string, unknown> = {
      plan_name: planInfo.name,
      plan_id: priceId,
      subscription_status: isTrial ? "trialing" : "active",
      trial_end: isTrial ? iso(activeSubscription.trial_end) : null,
      current_period_start: iso(period.start),
      current_period_end: iso(period.end),
      max_businesses: planInfo.maxBusinesses,
    };

    await supabaseAdmin.from("profiles").update(updatePayload).eq("id", user.id);

    return new Response(JSON.stringify({ 
      valid: true, 
      status: activeSubscription.status,
      plan: planInfo.name,
      trialEnd: activeSubscription.trial_end 
        ? new Date(activeSubscription.trial_end * 1000).toISOString() 
        : null,
      periodEnd: iso(period.end),
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error verifying subscription:", message);
    return new Response(JSON.stringify({ valid: false, error: message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
