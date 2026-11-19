import {
  ensureWallet,
  findEntryByReference,
  getWalletByUser,
  insertEntry,
  listEntriesByUser,
  lockWallet,
  runInTransaction,
  setBalance,
  type Tx,
} from "./wallet.repository";

export class InvalidAmountError extends Error {}
export class InsufficientFundsError extends Error {}
export class InvalidMovementError extends Error {}

export const CREDIT_TYPES = [
  "deposit",
  "bet_win",
  "bet_refund",
  "casino_win",
  "casino_refund",
  "bonus",
  "adjustment_credit",
  "test_credit", // solo desarrollo
] as const;

export const DEBIT_TYPES = [
  "withdrawal",
  "bet_stake",
  "casino_bet",
  "adjustment_debit",
  "test_debit", // solo desarrollo
] as const;

export type CreditType = (typeof CREDIT_TYPES)[number];
export type DebitType = (typeof DEBIT_TYPES)[number];

// Tope de seguridad por movimiento: 1.000.000.000 centavos
const MAX_AMOUNT = 1_000_000_000;

type MovementInput = {
  userId: string;
  type: string;
  // Siempre positivo; el sentido lo decide credit/debit
  amount: number;
  reference: string;
  meta?: Record<string, unknown>;
  // Si otro módulo ya abrió una transacción, el movimiento se une a ella
  tx?: Tx;
};

async function applyMovement(input: MovementInput, sign: 1 | -1) {
  const { userId, type, amount, reference, meta } = input;

  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    throw new InvalidAmountError("El monto debe ser un entero positivo en centavos");
  }
  if (!reference.trim()) {
    throw new InvalidMovementError("Todo movimiento necesita una referencia única");
  }

  const work = async (tx: Tx) => {
    await ensureWallet(tx, userId);
    const w = await lockWallet(tx, userId);

    // Idempotencia: si esta referencia ya se aplicó, se devuelve tal cual
    const existing = await findEntryByReference(tx, w.id, reference);
    if (existing) return { entry: existing, duplicated: true };

    const signed = sign * amount;
    const newBalance = w.balance + signed;
    if (newBalance < 0) {
      throw new InsufficientFundsError("Saldo insuficiente");
    }

    await setBalance(tx, w.id, newBalance);
    const entry = await insertEntry(tx, {
      walletId: w.id,
      type,
      amount: signed,
      balanceAfter: newBalance,
      reference,
      meta: meta ?? null,
    });
    return { entry, duplicated: false };
  };

  return input.tx ? work(input.tx) : runInTransaction(work);
}

export function credit(input: Omit<MovementInput, "type"> & { type: CreditType }) {
  if (!CREDIT_TYPES.includes(input.type)) {
    throw new InvalidMovementError("Tipo de crédito no permitido");
  }
  return applyMovement(input, 1);
}

export function debit(input: Omit<MovementInput, "type"> & { type: DebitType }) {
  if (!DEBIT_TYPES.includes(input.type)) {
    throw new InvalidMovementError("Tipo de débito no permitido");
  }
  return applyMovement(input, -1);
}

export async function getWalletSummary(userId: string, limit = 20) {
  const w = await getWalletByUser(userId);
  const entries = await listEntriesByUser(userId, limit);
  return {
    balance: w?.balance ?? 0,
    currency: w?.currency ?? "COP",
    entries,
  };
}

// Los movimientos de prueba solo existen en desarrollo y con la variable activada
export function testMovementsEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_TEST_MOVEMENTS === "true"
  );
}
