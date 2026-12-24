import { isActivePaidPlan, type PlanProfile } from "./planEntitlements";
import { FREE_MODE } from "./freeMode";

/** A loaded, exhausted free balance prompts an upgrade, never a dashboard lock. */
export function shouldPromptCreditUpgrade(input: {
  ready: boolean;
  profile: PlanProfile | null;
  credits: number;
  agencyCredits: number;
  businessCredits: number;
}, freeMode = FREE_MODE): boolean {
  return !freeMode && input.ready && !isActivePaidPlan(input.profile)
    && Math.max(0, input.credits) + Math.max(0, input.agencyCredits)
      + Math.max(0, input.businessCredits) === 0;
}