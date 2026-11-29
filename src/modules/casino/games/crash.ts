import { randomInt } from "node:crypto";

const RTP = 0.97;
export const CRASH_MIN = 1.01, CRASH_MAX = 1000;

export function playCrash(bet: number, target: number) {
  const r = randomInt(1_000_000_000) / 1_000_000_000; // [0,1)
  const crashPoint = Math.max(1, Math.floor((100 * RTP) / (1 - r)) / 100);
  const win = crashPoint >= target;
  return { winAmount: win ? Math.floor(bet * target) : 0, result: { crashPoint, target, win } };
}
