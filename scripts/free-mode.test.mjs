import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { FREE_MODE, freeModeGrant } from "../src/lib/freeMode.ts";
import { isActivePaidPlan, managedLocationLimit, includesPremiumModules } from "../src/lib/planEntitlements.ts";
import { activePlanTier, managedLocationLimit as serverLimit, hasUnlimitedAiReplies } from "../supabase/functions/_shared/plan-access.ts";

test("finishing onboarding grants full access on client and server without Stripe", () => {
  const profile = freeModeGrant(3);
  expect(isActivePaidPlan(profile)).toBe(true);
  expect(includesPremiumModules(profile)).toBe(true);
  expect(managedLocationLimit(profile)).toBe(999);
  expect(activePlanTier(profile)).toBe("business");
  expect(serverLimit(profile)).toBe(999);
  expect(hasUnlimitedAiReplies(profile)).toBe(true);
  expect(freeModeGrant(20000).credits).toBe(20000);
});

test("payment entry points follow the free mode switch", () => {
  expect(FREE_MODE).toBe(true);
  for (const file of [
    "src/components/UpgradeDialog.tsx", "src/components/ranki/RankiPricingSection.tsx",
    "src/pages/Auth.tsx", "src/pages/Onboarding.tsx", "src/routes/checkout.tsx",
    "src/routes/shop/checkout.tsx", "src/routes/boutique/nfc.tsx",
  ]) expect(readFileSync(file, "utf8")).toContain("FREE_MODE");
});
