// Same numeric amount, currency symbol swapped by locale — no EUR/USD
// conversion is applied (by design: same price everywhere, just "$"
// instead of "€" for English visitors). Keep this logic in sync with the
// identical helper duplicated in the Supabase edge functions
// (create-shop-checkout, create-nfc-checkout) since edge functions run in
// an isolated Deno runtime and can't import from src/.

/** No-op conversion: returns the same amount, rounded to 2 decimals. */
export function eurToUsd(amountEur: number): number {
  return Math.round(amountEur * 100) / 100;
}

/** Formats a price for display: "$19.99" in English, "19,99 €" in French — same number. */
export function formatPrice(amountEur: number, isEn: boolean): string {
  if (isEn) {
    return `$${eurToUsd(amountEur).toFixed(2)}`;
  }
  return `${amountEur.toFixed(2).replace(".", ",")} €`;
}
