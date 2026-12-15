import { randomInt } from "node:crypto";
import {
  SLOT_REELS,
  SLOT_ROWS,
  SLOT_SYMBOLS,
  evaluateSlotGrid,
  type SlotSymbolId as SlotSymbol,
} from "./catalog";

export { SLOT_SYMBOLS, type SlotSymbol };

// Tiras fijas de 40 posiciones (frecuencias en SLOT_WEIGHTS). Cada rodillo para en una posición
// al azar y muestra 3 casillas seguidas: la rejilla visible es exactamente la que se paga.
const STRIPS: readonly (readonly SlotSymbol[])[] = [
  ["limon","campana","limon","cereza","bar","siete","campana","campana","bar","cereza","limon","cereza","campana","cereza","cereza","diamante","bar","diamante","cereza","limon","campana","limon","bar","diamante","cereza","cereza","siete","limon","bar","limon","siete","limon","cereza","bar","cereza","campana","siete","campana","cereza","limon"],
  ["limon","campana","siete","bar","cereza","cereza","bar","bar","campana","limon","cereza","limon","siete","limon","limon","limon","cereza","campana","siete","bar","cereza","campana","cereza","limon","campana","cereza","cereza","siete","limon","campana","bar","diamante","cereza","diamante","bar","limon","diamante","cereza","cereza","campana"],
  ["cereza","campana","bar","campana","bar","siete","limon","limon","siete","limon","limon","diamante","campana","bar","limon","limon","bar","limon","campana","diamante","cereza","cereza","cereza","limon","diamante","bar","cereza","siete","campana","campana","cereza","bar","siete","cereza","cereza","cereza","campana","limon","cereza","cereza"],
  ["campana","cereza","bar","limon","bar","siete","bar","bar","cereza","cereza","campana","campana","diamante","cereza","limon","campana","limon","siete","siete","bar","limon","cereza","cereza","limon","diamante","limon","cereza","cereza","limon","siete","cereza","campana","diamante","limon","limon","campana","bar","campana","cereza","cereza"],
  ["siete","cereza","campana","cereza","limon","cereza","siete","campana","campana","siete","limon","diamante","bar","bar","diamante","bar","limon","cereza","cereza","limon","campana","diamante","cereza","cereza","campana","cereza","limon","cereza","limon","cereza","limon","siete","limon","cereza","campana","bar","bar","bar","campana","limon"],
];

export function playSlots(bet: number) {
  // grid[rodillo][fila], fila 0 = arriba
  const grid = STRIPS.slice(0, SLOT_REELS).map((strip) => {
    const stop = randomInt(strip.length);
    return Array.from({ length: SLOT_ROWS }, (_, i) => strip[(stop + i) % strip.length]);
  });
  const wins = evaluateSlotGrid(grid, bet);
  const winAmount = wins.reduce((a, w) => a + w.pay, 0);
  return {
    winAmount,
    result: { grid, wins, multiplier: Math.round((winAmount / bet) * 100) / 100 },
  };
}
