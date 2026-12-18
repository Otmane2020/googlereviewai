-- A retried Stripe Checkout/invoice event must never refill consumed trial credits.
BEGIN;

CREATE TABLE IF NOT EXISTS public.stripe_subscription_credit_grants (
  grant_key text PRIMARY KEY,
  stripe_subscription_id text NOT NULL,
  user_id uuid NOT NULL,
  trial_grant boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS stripe_subscription_trial_grants_user_idx ON public.stripe_subscription_credit_grants(user_id) WHERE trial_grant;
ALTER TABLE public.stripe_subscription_credit_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.stripe_subscription_credit_grants FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.stripe_subscription_credit_grants TO service_role;

CREATE OR REPLACE FUNCTION public.grant_stripe_subscription_credits(
  p_grant_key text, p_subscription_id text, p_user_id uuid, p_profile jsonb
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $fn$
BEGIN
  INSERT INTO public.stripe_subscription_credit_grants (grant_key, stripe_subscription_id, user_id, trial_grant)
  VALUES (p_grant_key, p_subscription_id, p_user_id, COALESCE(p_profile->>'subscription_status' = 'trialing', false))
  ON CONFLICT (grant_key) DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;

  UPDATE public.profiles SET
    plan_name = p_profile->>'plan_name',
    plan_id = p_profile->>'plan_id',
    subscription_status = p_profile->>'subscription_status',
    trial_end = (p_profile->>'trial_end')::timestamptz,
    current_period_start = (p_profile->>'current_period_start')::timestamptz,
    current_period_end = (p_profile->>'current_period_end')::timestamptz,
    max_businesses = (p_profile->>'max_businesses')::integer,
    credits = (p_profile->>'credits')::integer,
    agency_total_credits = COALESCE((p_profile->>'agency_total_credits')::integer, agency_total_credits),
    billing_cycle = COALESCE(p_profile->>'billing_cycle', billing_cycle)
  WHERE id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Subscription profile not found'; END IF;
  RETURN true;
END;
$fn$;
REVOKE ALL ON FUNCTION public.grant_stripe_subscription_credits(text,text,uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_stripe_subscription_credits(text,text,uuid,jsonb) TO service_role;
COMMIT;
