import { assertCanWager } from "../responsible/responsible.service";
import { credit, debit, InvalidAmountError } from "../wallet/wallet.service";
import {
  findRoundForUpdate,
  insertRound,
  markRolledBack,
  markSettled,
  runInTransaction,
} from "./casino.repository";

export class RoundNotFoundError extends Error {}
export class RoundStateError extends Error {}

const ref = (provider: string, roundId: string, kind: "bet" | "win" | "refund") =>
  `casino:${provider}:${roundId}:${kind}`;

type RoundKey = { provider: string; providerRoundId: string };

// 1) El proveedor pide apostar: se registra la ronda y se descuenta, todo en una transacción
export async function placeBet(
  input: RoundKey & { userId: string; gameId: string; amount: number },
) {
  const { userId, provider, providerRoundId, gameId, amount } = input;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new InvalidAmountError("El monto debe ser un entero positivo en centavos");
  }

  return runInTransaction(async (tx) => {
    const round = await insertRound(tx, {
      userId,
      provider,
      providerRoundId,
      gameId,
      betAmount: amount,
    });

    // Si la ronda ya existía, la apuesta ya se aplicó: no se cobra otra vez
    if (!round) {
      const existing = await findRoundForUpdate(tx, provider, providerRoundId);
      return { round: existing!, duplicated: true };
    }

    await assertCanWager(tx, userId, amount);
    await debit({
      userId,
      type: "casino_bet",
      amount,
      reference: ref(provider, providerRoundId, "bet"),
      meta: { gameId, provider },
      tx,
    });
    return { round, duplicated: false };
  });
}

// 2) El proveedor informa el resultado: se paga lo ganado y se cierra la ronda
export async function settleRound(input: RoundKey & { winAmount: number }) {
  const { provider, providerRoundId, winAmount } = input;
  if (!Number.isSafeInteger(winAmount) || winAmount < 0) {
    throw new InvalidAmountError("El premio debe ser un entero en centavos (0 o más)");
  }

  return runInTransaction(async (tx) => {
    const round = await findRoundForUpdate(tx, provider, providerRoundId);
    if (!round) throw new RoundNotFoundError("Ronda inexistente");
    if (round.status === "settled") return { round, duplicated: true };
    if (round.status !== "open") {
      throw new RoundStateError(`La ronda está ${round.status}`);
    }

    if (winAmount > 0) {
      await credit({
        userId: round.userId,
        type: "casino_win",
        amount: winAmount,
        reference: ref(provider, providerRoundId, "win"),
        meta: { gameId: round.gameId, provider },
        tx,
      });
    }
    const updated = await markSettled(tx, round.id, winAmount);
    return { round: updated, duplicated: false };
  });
}

// 3) El proveedor cancela una ronda abierta: se devuelve la apuesta
export async function rollbackRound(input: RoundKey) {
  const { provider, providerRoundId } = input;

  return runInTransaction(async (tx) => {
    const round = await findRoundForUpdate(tx, provider, providerRoundId);
    if (!round) throw new RoundNotFoundError("Ronda inexistente");
    if (round.status === "rolled_back") return { round, duplicated: true };
    if (round.status !== "open") {
      throw new RoundStateError("Solo se puede revertir una ronda abierta");
    }

    await credit({
      userId: round.userId,
      type: "casino_refund",
      amount: round.betAmount,
      reference: ref(provider, providerRoundId, "refund"),
      meta: { gameId: round.gameId, provider },
      tx,
    });
    const updated = await markRolledBack(tx, round.id);
    return { round: updated, duplicated: false };
  });
}
