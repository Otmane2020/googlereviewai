// Shared EUR → USD conversion used wherever a price must be shown/charged
// in USD for English-locale (international) visitors. Keep this in sync
// with the identical constant duplicated in the Supabase edge functions
// (create-shop-checkout, create-nfc-checkout) since edge functions run in
// an isolated Deno runtime and can't import from src/.
export const EUR_TO_USD_RATE = 1.08;

/** Converts a EUR amount to a USD amount, rounded to 2 decimals. */
export function eurToUsd(amountEur: number): number {
  return Math.round(amountEur * EUR_TO_USD_RATE * 100) / 100;
}

/** Formats a EUR price for display: "$21.59" in English, "19,99 €" in French. */
export function formatPrice(amountEur: number, isEn: boolean): string {
  if (isEn) {
    return `$${eurToUsd(amountEur).toFixed(2)}`;
  }
  return `${amountEur.toFixed(2).replace(".", ",")} €`;
}
