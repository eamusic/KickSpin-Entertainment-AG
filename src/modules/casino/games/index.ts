import { randomUUID } from "node:crypto";
import { placeBet, rollbackRound, settleRound } from "../casino.service";
import { lastRoundAt } from "../casino.repository";
import { playSlots } from "./slots";
import { playRoulette, isValidRouletteBet } from "./roulette";
import { playDice, DICE_MIN, DICE_MAX } from "./dice";
import { playCrash, CRASH_MIN, CRASH_MAX } from "./crash";

import { GAME_IDS, MAX_BET, MIN_BET, SLOT_BET_STEP, SLOT_MIN_ROUND_MS, type GameId } from "./catalog";

export { GAME_IDS, MAX_BET, MIN_BET, type GameId };
export const GAME_PROVIDER = "kickspin";

export class GameInputError extends Error {}

type Outcome = { winAmount: number; result: unknown };

function resolve(game: GameId, amount: number, params: any): Outcome {
  switch (game) {
    case "tragamonedas":
      return playSlots(amount);
    case "ruleta":
      if (!isValidRouletteBet(params?.bet)) throw new GameInputError("Apuesta de ruleta inválida");
      return playRoulette(amount, params.bet);
    case "dados": {
      const chance = Number(params?.chance);
      if (!Number.isFinite(chance) || chance < DICE_MIN || chance > DICE_MAX)
        throw new GameInputError(`La probabilidad debe estar entre ${DICE_MIN} y ${DICE_MAX}`);
      return playDice(amount, chance);
    }
    case "crash": {
      const target = Number(params?.target);
      if (!Number.isFinite(target) || target < CRASH_MIN || target > CRASH_MAX)
        throw new GameInputError(`El objetivo debe estar entre x${CRASH_MIN} y x${CRASH_MAX}`);
      return playCrash(amount, target);
    }
  }
}

export async function runGame(input: { userId: string; game: string; amount: number; params?: unknown }) {
  const { userId, amount } = input;
  if (!(GAME_IDS as readonly string[]).includes(input.game)) throw new GameInputError("Juego desconocido");
  const game = input.game as GameId;
  if (!Number.isInteger(amount) || amount < MIN_BET || amount > MAX_BET)
    throw new GameInputError(`La apuesta debe estar entre ${MIN_BET / 100} y ${MAX_BET / 100}`);

  // Ritmo mínimo de la tragamonedas también en el servidor (no solo en la animación)
  if (game === "tragamonedas") {
    if (amount % SLOT_BET_STEP !== 0)
      throw new GameInputError(`En la tragamonedas la apuesta va en múltiplos de ${SLOT_BET_STEP / 100} (20 líneas)`);
    const last = await lastRoundAt(userId, game);
    if (last && Date.now() - last.getTime() < SLOT_MIN_ROUND_MS - 300)
      throw new GameInputError("Espera a que termine el giro anterior");
  }

  // Se valida la jugada ANTES de cobrar: una petición inválida nunca toca la billetera
  const key = { provider: GAME_PROVIDER, providerRoundId: randomUUID() };
  const outcome = resolve(game, amount, input.params);

  await placeBet({ ...key, userId, gameId: game, amount });
  try {
    await settleRound({ ...key, winAmount: outcome.winAmount });
  } catch (e) {
    await rollbackRound(key); // si el pago falla, se devuelve la apuesta
    throw e;
  }
  return { roundId: key.providerRoundId, game, bet: amount, win: outcome.winAmount, result: outcome.result };
}
