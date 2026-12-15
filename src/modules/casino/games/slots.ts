import { randomInt } from "node:crypto";

import {
  SLOT_PAY3 as PAY3,
  SLOT_PAY_TWO_CHERRIES as PAY_TWO_CHERRIES,
  SLOT_SYMBOLS,
  SLOT_WEIGHTS as WEIGHTS,
  type SlotSymbolId as SlotSymbol,
} from "./catalog";

export { SLOT_SYMBOLS, type SlotSymbol };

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
