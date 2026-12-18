import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";

const checkout = readFileSync("supabase/functions/create-checkout/index.ts", "utf8");
const webhook = readFileSync("supabase/functions/stripe-webhook/index.ts", "utf8");
const migration = readFileSync("supabase/migrations/20261016114500_stripe_credit_pack_purchases.sql", "utf8");
const settings = readFileSync("supabase/config.toml", "utf8");
const modal = readFileSync("src/components/UpgradeDialog.tsx", "utf8");

test("Stripe credit packs use the same trusted live Stripe price IDs at checkout and fulfillment", () => {
  const packIds = {
    credits_10: "price_1SrrYEEfti9t9nN9N8l9AaA1",
    credits_100: "price_1SrrYFEfti9t9nN9Y4zxBb3p",
    credits_330: "price_1SrrYGEfti9t9nN9z01pdk3y",
    credits_660: "price_1SrrYIEfti9t9nN9q8NplGxN",
    credits_1000: "price_1SrrYJEfti9t9nN9Bv7IhpUP",
    credits_1660: "price_1SrrYKEfti9t9nN920sUpYws",
    credits_3330: "price_1SrrYMEfti9t9nN9fqqz5xfd",
    credits_6660: "price_1SrrYNEfti9t9nN9deRwwVI3",
    credits_10000: "price_1SrrYOEfti9t9nN9TxSVXmcs",
  };
  for (const [key, id] of Object.entries(packIds)) {
    expect(checkout).toContain(`${key}: "${id}"`);
    expect(webhook).toContain(`"${id}": ${Number(key.split("_")[1])}`);
  }
});

test("Stripe must be able to call signed webhook while checkout remains JWT protected", () => {
  expect(settings).toMatch(/\[functions\.stripe-webhook\]\s*verify_jwt\s*=\s*false/);
  expect(settings).toMatch(/\[functions\.create-checkout\]\s*verify_jwt\s*=\s*true/);
  expect(settings).toMatch(/\[functions\.create-portal-session\]\s*verify_jwt\s*=\s*true/);
  expect(webhook).toContain("constructEventAsync");
  expect(webhook).toContain('if (!webhookSecret)');
  expect(webhook).not.toContain("event = JSON.parse(body)");
});

test("one-time credits are granted once, after Stripe confirms paid status", () => {
  expect(webhook).toContain('session.mode === "payment" && session.payment_status === "paid"');
  expect(webhook).toContain('case "checkout.session.async_payment_succeeded"');
  expect(webhook).toContain('"grant_stripe_checkout_credits"');
  expect(webhook).toContain("listLineItems");
  expect(migration).toContain("PRIMARY KEY");
  expect(migration).toContain("ON CONFLICT (stripe_session_id) DO NOTHING");
  expect(migration).toContain("COALESCE(credits, 0) + p_credits");
  expect(migration).toContain("REVOKE ALL ON FUNCTION");
  expect(migration).toContain("GRANT EXECUTE ON FUNCTION");
});

test("payment modal surfaces server error rather than hiding it", () => {
  expect(modal).toContain('checkoutErrorMessage(');
  expect(modal).toContain("window.location.assign(data.url)");
  expect(checkout).toContain("STRIPE_NOT_CONFIGURED");
  expect(checkout).toContain("STRIPE_AUTH_FAILED");
  expect(checkout).toContain("STRIPE_PRICE_MISMATCH");
  expect(checkout).toContain("safeOrigin");
});


import { checkoutTrialData, isVerifiedTrial, trialAlreadyUsed, invoiceSubscriptionId, subscriptionPeriod } from "../supabase/functions/_shared/subscription-trial.ts";
import { isActivePaidPlan } from "../src/lib/planEntitlements.ts";
import { activePlanTier } from "../supabase/functions/_shared/plan-access.ts";

test("all first recurring checkouts require a payment method and offer exactly three days", () => {
  const embedded = readFileSync("supabase/functions/create-embedded-checkout/index.ts", "utf8");
  for (const source of [checkout, embedded]) {
    expect(source).toContain('payment_method_collection: "always"');
    expect(source).toContain("subscription_data: checkoutTrialData(eligibleForTrial, user.id)");
  }
  expect(checkout).toContain("hasSubscriptions && !usedTrial");
  expect(checkoutTrialData(true, "user").trial_period_days).toBe(3);
  expect(checkoutTrialData(true, "user").trial_settings.end_behavior.missing_payment_method).toBe("cancel");
  expect(checkoutTrialData(false, "user").trial_period_days).toBeUndefined();
  expect(trialAlreadyUsed({ status: "canceled", trial_start: 1 })).toBe(true);
});

test("only marked, payment-method-backed, unexpired Stripe trials grant access", () => {
  const start = Math.floor(Date.now() / 1000);
  const trial = {status:"trialing", trial_start:start, trial_end:start + 259200, metadata:{reviewsai_trial_days:"3"}, default_payment_method:"pm_test"};
  expect(isVerifiedTrial(trial)).toBe(true);
  expect(isVerifiedTrial({...trial, metadata:{}})).toBe(false);
  expect(isVerifiedTrial({...trial, default_payment_method:null})).toBe(false);
  expect(isVerifiedTrial(trial, (trial.trial_end + 1) * 1000)).toBe(false);
  for (const plan_name of ["Starter", "Pro", "Business"]) {
    const profile = {plan_name, subscription_status:"trialing", trial_end:new Date(trial.trial_end * 1000).toISOString()};
    expect(isActivePaidPlan(profile)).toBe(true);
    expect(activePlanTier(profile)).toBe(plan_name.toLowerCase());
    const expired = {...profile, trial_end:"2000-01-01T00:00:00Z"};
    expect(isActivePaidPlan(expired)).toBe(false);
    expect(activePlanTier(expired)).toBe("free");
    expect(isActivePaidPlan({...profile, subscription_status:"past_due"})).toBe(false);
    expect(activePlanTier({...profile, subscription_status:"trial"})).toBe("free");
  }
});

test("Basil invoice and period fields, first charge failure and credit-grant idempotency", () => {
  expect(invoiceSubscriptionId({parent:{subscription_details:{subscription:"sub_test"}}})).toBe("sub_test");
  expect(invoiceSubscriptionId({subscription:"sub_legacy"})).toBe("sub_legacy");
  expect(subscriptionPeriod({items:{data:[{current_period_start:1,current_period_end:2}]}})).toEqual({start:1,end:2});
  expect(webhook).toContain('case "invoice.payment_failed"');
  expect(webhook).toContain('case "invoice.paid"');
  expect(webhook).toContain('subscription_status: "past_due"');
  expect(webhook).not.toContain("stripe.subscriptions.cancel(subscription.id)");
  expect(webhook).toContain("grant_stripe_subscription_credits");
  const migration = readFileSync("supabase/migrations/20261218200000_idempotent_subscription_credit_grants.sql","utf8");
  expect(migration).toContain("ON CONFLICT (grant_key) DO NOTHING");
  expect(migration).toContain("TO service_role");
  const cart = readFileSync("src/pages/Checkout.tsx", "utf8");
  expect(cart).toContain('invoke("create-checkout"');
  expect(cart).not.toContain('invoke("create-payment-intent"');
});
