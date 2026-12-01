-- Paid-only ReviewsAI access: remove lifetime welcome credits and meter demo generation.
BEGIN;

-- Keep the existing auth trigger intact, but stop granting complimentary credits.
CREATE OR REPLACE FUNCTION public.give_welcome_credits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  RETURN NEW;
END;
$fn$;

-- Remove only legacy complimentary balances. Preserve every account with a
-- recorded paid credit purchase or another non-welcome credit transaction.
UPDATE public.profiles p
SET credits = 0
WHERE (p.plan_name IS NULL OR btrim(p.plan_name) = '' OR lower(btrim(p.plan_name)) = 'free')
  AND COALESCE(p.credits, 0) > 0
  AND NOT EXISTS (
    SELECT 1
    FROM public.credits_history h
    WHERE h.user_id = p.id
      AND h.type NOT IN ('bonus', 'usage', 'monthly_refill')
  );

-- Atomically debit one paid credit for a generated public-demo response.
CREATE OR REPLACE FUNCTION public.consume_demo_ai_credit(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  new_balance integer;
BEGIN
  UPDATE public.profiles
  SET credits = credits - 1
  WHERE id = p_user_id AND credits > 0
  RETURNING credits INTO new_balance;

  IF new_balance IS NULL THEN
    RETURN -1;
  END IF;

  INSERT INTO public.credits_history(user_id, amount, type, description)
  VALUES (p_user_id, -1, 'usage', 'Réponse IA de démonstration');

  RETURN new_balance;
END;
$fn$;

REVOKE ALL ON FUNCTION public.consume_demo_ai_credit(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_demo_ai_credit(uuid) TO service_role;

COMMIT;
