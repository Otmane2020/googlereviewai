import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@14.21.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { hasSubscriptionAccess, subscriptionPeriod } from "../_shared/subscription-trial.ts";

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

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user?.email) {
      throw new Error("Unauthorized");
    }

    // Include the verified current trial, even if it belongs to a different currency customer.
    const subscriptions: Stripe.Subscription[] = [];
    for await (const customer of stripe.customers.list({ email: user.email, limit: 100 })) {
      if (customer.metadata?.supabase_user_id && customer.metadata.supabase_user_id !== user.id) continue;
      for await (const sub of stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 100 })) {
        if (hasSubscriptionAccess(sub)) subscriptions.push(sub);
      }
    }
    const iso = (value: number | null | undefined) => value ? new Date(value * 1000).toISOString() : null;
    const activeSubscriptions = subscriptions.map((sub) => {
      const period = subscriptionPeriod(sub);
      return {
        id: sub.id, status: sub.status, priceId: sub.items.data[0]?.price.id,
        productId: sub.items.data[0]?.price.product, currentPeriodEnd: iso(period.end),
        currentPeriodStart: iso(period.start), cancelAtPeriodEnd: sub.cancel_at_period_end,
        trialEnd: sub.status === "trialing" ? iso(sub.trial_end) : null,
        isTrialing: sub.status === "trialing",
      };
    });

    return new Response(JSON.stringify({ subscriptions: activeSubscriptions }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error:", message);
    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
