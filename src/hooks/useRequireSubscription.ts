import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isActivePaidPlan } from "@/lib/planEntitlements";
import { FREE_MODE } from "@/lib/freeMode";

interface SubscriptionState {
  loading: boolean;
  valid: boolean;
  plan: string | null;
  status: string | null;
}

export const useRequireSubscription = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<SubscriptionState>({
    loading: true,
    valid: false,
    plan: null,
    status: null,
  });

  useEffect(() => {
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }

    let cancelled = false;
    setState({ loading: true, valid: false, plan: null, status: null });
    void (async () => {
      const { data: profile, error } = await supabase.from("profiles")
        .select("plan_name, subscription_status, current_period_end, trial_end, credits")
        .eq("id", user.id).maybeSingle();
      if (cancelled) return;
      if (error || !profile) {
        setState({ loading: false, valid: false, plan: null, status: null });
        navigate("/onboarding", { replace: true });
        return;
      }
      const paidSubscription = isActivePaidPlan(profile);
      const creditStatus = (profile.subscription_status || "").toLowerCase();
      const paidCreditPack = !FREE_MODE && !profile.plan_name
        && !["trial", "trialing", "cancelled", "canceled", "trial_expired"].includes(creditStatus)
        && Number(profile.credits || 0) > 0;
      const valid = paidSubscription || paidCreditPack;
      setState({ loading: false, valid, plan: profile.plan_name || (paidCreditPack ? "Credits" : null), status: profile.subscription_status });
      if (!valid) navigate("/onboarding", { replace: true });
    })();

    return () => { cancelled = true; };
  }, [user?.id, navigate]);

  return state;
};
