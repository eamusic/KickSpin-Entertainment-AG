import { randomInt } from "node:crypto";

export const SLOT_SYMBOLS = ["cereza", "limon", "campana", "bar", "siete", "diamante"] as const;
export type SlotSymbol = (typeof SLOT_SYMBOLS)[number];

// Pesos sobre 100 y pagos (x apuesta) por 3 iguales. RTP teórico: 95,70 %.
const WEIGHTS: Record<SlotSymbol, number> = { cereza: 30, limon: 26, campana: 20, bar: 12, siete: 8, diamante: 4 };
const PAY3: Record<SlotSymbol, number> = { cereza: 5, limon: 12, campana: 27, bar: 60, siete: 150, diamante: 400 };
const PAY_TWO_CHERRIES = 1;

function pick(): SlotSymbol {
  let n = randomInt(100);
  for (const s of SLOT_SYMBOLS) {
    if (n < WEIGHTS[s]) return s;
    n -= WEIGHTS[s];
  }
  return "cereza";
}

export function playSlots(bet: number) {
  const reels = [pick(), pick(), pick()] as SlotSymbol[];
  let mult = 0;
  if (reels[0] === reels[1] && reels[1] === reels[2]) mult = PAY3[reels[0]];
  else if (reels.filter((s) => s === "cereza").length === 2) mult = PAY_TWO_CHERRIES;
  return { winAmount: Math.floor(bet * mult), result: { reels, multiplier: mult } };
}
