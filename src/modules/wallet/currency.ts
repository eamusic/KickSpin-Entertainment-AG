export const CURRENCIES = ["EUR", "CHF", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

// Moneda en la que se juega y en la que se miden todas las reglas
export const BASE_CURRENCY: Currency = "EUR";

export function isCurrency(value: unknown): value is Currency {
  return CURRENCIES.includes(value as Currency);
}
