/**
 * Temporary launch mode: the whole product is free and no payment can be started.
 * Set to false to restore the Stripe plans, trials and credit packs, then remove
 * the complimentary access from profiles whose plan_id is FREE_MODE_PLAN_ID.
 */
export const FREE_MODE: boolean = true;
export const FREE_MODE_PLAN_ID = "free_mode";

/** Full access granted when a user finishes onboarding; existing credits are kept. */
export const freeModeGrant = (credits?: number | null) => ({
  onboarding_completed: true,
  plan_name: "Business",
  plan_id: FREE_MODE_PLAN_ID,
  subscription_status: "active",
  current_period_end: null,
  trial_end: null,
  max_businesses: 999,
  credits: Math.max(Number(credits ?? 0), 10000),
});
