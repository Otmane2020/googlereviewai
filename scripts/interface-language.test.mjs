import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { normalizeLanguage, resolveAutomaticLanguage } from "../src/i18n/language-preference.ts";

test("country default is preserved when the hosting platform supplies it", () => {
  expect(resolveAutomaticLanguage("FR", ["en-US"])).toBe("fr");
  expect(resolveAutomaticLanguage("US", ["fr-FR"])).toBe("en");
});
test("missing or invalid geolocation falls back to the browser's supported language", () => {
  expect(resolveAutomaticLanguage(null, ["fr-FR", "en-US"])).toBe("fr");
  expect(resolveAutomaticLanguage("XX", ["fr-CA"])).toBe("fr");
  expect(resolveAutomaticLanguage(null, ["es-ES", "en-GB"])).toBe("en");
  expect(resolveAutomaticLanguage(null, ["de-DE"])).toBe("en");
  expect(normalizeLanguage("fr_CA")).toBe("fr");
});
test("mobile launch header exposes the language control and hamburger without a minimum viewport", () => {
  const landing = readFileSync(new URL("../src/components/launch/ProductHuntLanding.tsx", import.meta.url), "utf8");
  expect(landing).toContain("<LanguageSwitcher compact />");
  expect(landing).toContain('className="flex h-11 w-11 shrink-0');
  expect(landing).toContain("overflow-x-clip");
  const dashboard = readFileSync(new URL("../src/components/DashboardHeader.tsx", import.meta.url), "utf8");
  expect(dashboard).toContain("<LanguageSwitcher compact />");
});
