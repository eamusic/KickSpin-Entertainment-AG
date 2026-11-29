import { randomInt } from "node:crypto";

const RTP = 0.97;
export const DICE_MIN = 1, DICE_MAX = 95; // % de probabilidad de ganar

export function playDice(bet: number, chance: number) {
  const roll = randomInt(10000) / 100; // 0,00 – 99,99
  const win = roll < chance;
  const mult = RTP / (chance / 100);
  return {
    winAmount: win ? Math.floor(bet * mult) : 0,
    result: { roll, chance, win, multiplier: Math.round(mult * 10000) / 10000 },
  };
}
