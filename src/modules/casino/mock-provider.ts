import { isDemo } from "../demo/demo";
import { randomInt, randomUUID } from "node:crypto";
import { placeBet, rollbackRound, settleRound } from "./casino.service";

export const MOCK_PROVIDER = "mock";
export const MOCK_GAME = "moneda-demo";

// Juego demo: 48% de ganar y pagar el doble => retorno teórico del 96%
const WIN_CHANCE_PER_10000 = 4800;

export type MockScenario = "normal" | "duplicate_bet" | "duplicate_win" | "rollback";

export function mockCasinoEnabled() {
  if (isDemo()) return true;
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_MOCK_CASINO === "true"
  );
}

export async function runMockRound(input: {
  userId: string;
  amount: number;
  scenario: MockScenario;
}) {
  const { userId, amount, scenario } = input;
  const key = { provider: MOCK_PROVIDER, providerRoundId: randomUUID() };

  const bet = await placeBet({ ...key, userId, gameId: MOCK_GAME, amount });

  // Un proveedor real puede repetir la llamada de apuesta: no debe cobrar dos veces
  let betRepeated: boolean | undefined;
  if (scenario === "duplicate_bet") {
    betRepeated = (await placeBet({ ...key, userId, gameId: MOCK_GAME, amount })).duplicated;
  }

  if (scenario === "rollback") {
    const rb = await rollbackRound(key);
    return { roundId: key.providerRoundId, status: rb.round.status, bet: amount, win: 0, scenario };
  }

  const win = randomInt(0, 10_000) < WIN_CHANCE_PER_10000 ? amount * 2 : 0;
  const settled = await settleRound({ ...key, winAmount: win });

  // También puede repetir la llamada de pago: no debe pagar dos veces
  let winRepeated: boolean | undefined;
  if (scenario === "duplicate_win") {
    winRepeated = (await settleRound({ ...key, winAmount: win })).duplicated;
  }

  return {
    roundId: key.providerRoundId,
    status: settled.round.status,
    bet: amount,
    win,
    scenario,
    betFirstTimeDuplicated: bet.duplicated,
    betRepeated,
    winRepeated,
  };
}
