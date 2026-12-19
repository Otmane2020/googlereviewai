/** Only Checkout sessions created by our server can start this trial. */
export const TRIAL_DAYS = 7;
/** Trial lengths we have issued; older 3-day trials stay valid until they end. */
export const ISSUED_TRIAL_DAYS = [3, 7];
export const TRIAL_MARKER = "reviewsai_trial_days";
export const TRIAL_DURATION_MS = TRIAL_DAYS * 24 * 60 * 60 * 1000;

type TrialSubscription = {
  status: string;
  trial_start?: number | null;
  trial_end?: number | null;
  metadata?: Record<string, string> | null;
  default_payment_method?: unknown;
};

export function checkoutTrialData(eligible: boolean, userId: string) {
  return {
    metadata: { supabase_user_id: userId, ...(eligible ? { [TRIAL_MARKER]: String(TRIAL_DAYS) } : {}) },
    ...(eligible ? {
      trial_period_days: TRIAL_DAYS,
      trial_settings: { end_behavior: { missing_payment_method: "cancel" as const } },
    } : {}),
  };
}

export function isVerifiedTrial(subscription: TrialSubscription, now = Date.now()): boolean {
  const start = (subscription.trial_start ?? 0) * 1000;
  const end = (subscription.trial_end ?? 0) * 1000;
  const markedDays = Number(subscription.metadata?.[TRIAL_MARKER]);
  return subscription.status === "trialing" &&
    ISSUED_TRIAL_DAYS.includes(markedDays) &&
    Boolean(subscription.default_payment_method) &&
    Number.isFinite(start) && Number.isFinite(end) &&
    start > 0 && end > now && end > start && end - start <= markedDays * 86_400_000 + 60_000;
}

export function trialAlreadyUsed(subscription: TrialSubscription): boolean {
  return Boolean(subscription.trial_start || subscription.trial_end ||
    subscription.metadata?.[TRIAL_MARKER]);
}

export function isBlockingSubscription(status: string) {
  return ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(status);
}

export function hasSubscriptionAccess(subscription: TrialSubscription): boolean {
  return subscription.status === "active" || isVerifiedTrial(subscription);
}

export const stripeObjectId = (value: any): string | null =>
  typeof value === "string" ? value : typeof value?.id === "string" ? value.id : null;

/** Basil+ moved invoice subscription references and periods to nested objects. */
export function invoiceSubscriptionId(invoice: any): string | null {
  return stripeObjectId(invoice.parent?.subscription_details?.subscription ?? invoice.subscription);
}

export function subscriptionPeriod(subscription: any): { start: number | null; end: number | null } {
  const item = subscription.items?.data?.[0];
  return {
    start: subscription.current_period_start ?? item?.current_period_start ?? subscription.trial_start ?? null,
    end: subscription.current_period_end ?? item?.current_period_end ?? subscription.trial_end ?? null,
  };
}
