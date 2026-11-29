import { randomInt } from "node:crypto";

export const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

export type RouletteBet =
  | { type: "pleno"; number: number }
  | { type: "rojo" | "negro" | "par" | "impar" | "bajo" | "alto" }
  | { type: "docena" | "columna"; index: 1 | 2 | 3 };

// Pago total (apuesta incluida) como múltiplo de la apuesta.
function multiplier(bet: RouletteBet, n: number): number {
  switch (bet.type) {
    case "pleno": return n === bet.number ? 36 : 0;
    case "rojo": return n > 0 && RED.has(n) ? 2 : 0;
    case "negro": return n > 0 && !RED.has(n) ? 2 : 0;
    case "par": return n > 0 && n % 2 === 0 ? 2 : 0;
    case "impar": return n % 2 === 1 ? 2 : 0;
    case "bajo": return n >= 1 && n <= 18 ? 2 : 0;
    case "alto": return n >= 19 ? 2 : 0;
    case "docena": return n >= 1 && Math.ceil(n / 12) === bet.index ? 3 : 0;
    case "columna": return n >= 1 && ((n - 1) % 3) + 1 === bet.index ? 3 : 0;
  }
}

export function isValidRouletteBet(b: any): b is RouletteBet {
  if (!b || typeof b.type !== "string") return false;
  if (b.type === "pleno") return Number.isInteger(b.number) && b.number >= 0 && b.number <= 36;
  if (b.type === "docena" || b.type === "columna") return [1, 2, 3].includes(b.index);
  return ["rojo", "negro", "par", "impar", "bajo", "alto"].includes(b.type);
}

export function playRoulette(bet: number, choice: RouletteBet) {
  const number = randomInt(37);
  const mult = multiplier(choice, number);
  return {
    winAmount: Math.floor(bet * mult),
    result: { number, color: number === 0 ? "verde" : RED.has(number) ? "rojo" : "negro", multiplier: mult },
  };
}
