import { formatMoney } from "@/lib/money";
import { recordAdminAction } from "../audit/audit.service";
import { credit, debit, lockUserWallet } from "../wallet/wallet.service";
import {
  countPending,
  findByClientRequest,
  insertRequest,
  listByUser,
  listForAdmin,
  lockRequest,
  runInTransaction,
  setStatus,
} from "./cashier.repository";

export class CashierError extends Error {}

const REQUEST_ID = /^[A-Za-z0-9_-]{8,80}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const METHODS = ["agent", "transfer"];
const MAX_PENDING = 5;

function cents(name: string, fallbackEuros: number) {
  const n = Number(process.env[name]);
  const euros = Number.isFinite(n) && n > 0 ? n : fallbackEuros;
  return Math.round(euros * 100);
}

// Límites en centavos de euro. Se cambian en el .env
export function cashLimits() {
  return {
    depositMin: cents("DEPOSIT_MIN_EUR", 10),
    depositMax: cents("DEPOSIT_MAX_EUR", 100_000),
    withdrawMin: cents("WITHDRAWAL_MIN_EUR", 10),
    withdrawMax: cents("WITHDRAWAL_MAX_EUR", 600_000),
  };
}

export const refCode = (id: string) => id.slice(0, 8).toUpperCase();

export const getMyRequests = (userId: string) => listByUser(userId, 30);
export const getRequestsForAdmin = (status: string | null) => listForAdmin(status, 100);

type DepositInput = { requestId: unknown; amount: unknown; method: unknown };
type WithdrawInput = DepositInput & { details: unknown };

export async function requestDeposit(userId: string, input: DepositInput) {
  const requestId = String(input.requestId ?? "");
  const amount = Number(input.amount);
  const method = String(input.method ?? "");
  const L = cashLimits();

  if (!REQUEST_ID.test(requestId)) throw new CashierError("Identificador de envío inválido");
  if (!Number.isSafeInteger(amount) || amount < L.depositMin || amount > L.depositMax) {
    throw new CashierError(`El depósito debe estar entre ${formatMoney(L.depositMin)} y ${formatMoney(L.depositMax)}`);
  }
  if (!METHODS.includes(method)) throw new CashierError("Método inválido");

  return runInTransaction(async (tx) => {
    await lockUserWallet(tx, userId); // serializa las solicitudes del mismo jugador
    const existing = await findByClientRequest(tx, userId, requestId);
    if (existing) return { request: existing, duplicated: true };

    if ((await countPending(tx, userId, "deposit")) >= MAX_PENDING) {
      throw new CashierError("Tienes demasiados depósitos pendientes. Espera a que se revisen.");
    }
    const request = await insertRequest(tx, { userId, requestId, kind: "deposit", amount, method });
    if (!request) throw new CashierError("No se pudo registrar la solicitud");
    return { request, duplicated: false };
  });
}

// El retiro retiene el dinero al solicitarlo: sale del saldo en la misma transacción
export async function requestWithdrawal(userId: string, input: WithdrawInput) {
  const requestId = String(input.requestId ?? "");
  const amount = Number(input.amount);
  const method = String(input.method ?? "");
  const details = String(input.details ?? "").trim();
  const L = cashLimits();

  if (!REQUEST_ID.test(requestId)) throw new CashierError("Identificador de envío inválido");
  if (!Number.isSafeInteger(amount) || amount < L.withdrawMin || amount > L.withdrawMax) {
    throw new CashierError(`El retiro debe estar entre ${formatMoney(L.withdrawMin)} y ${formatMoney(L.withdrawMax)}`);
  }
  if (!METHODS.includes(method)) throw new CashierError("Método inválido");
  if (details.length < 5 || details.length > 120) {
    throw new CashierError("Indica dónde quieres recibir el pago (entre 5 y 120 caracteres)");
  }

  return runInTransaction(async (tx) => {
    await lockUserWallet(tx, userId);
    const existing = await findByClientRequest(tx, userId, requestId);
    if (existing) return { request: existing, duplicated: true };

    if ((await countPending(tx, userId, "withdrawal")) >= MAX_PENDING) {
      throw new CashierError("Tienes demasiados retiros pendientes. Espera a que se revisen.");
    }
    const request = await insertRequest(tx, { userId, requestId, kind: "withdrawal", amount, method, details });
    if (!request) throw new CashierError("No se pudo registrar la solicitud");

    await debit({
      userId,
      type: "withdrawal",
      amount,
      reference: `cash:${request.id}:hold`,
      meta: { requestId: request.id, method },
      tx,
    });
    return { request, duplicated: false };
  });
}

// El jugador cancela su propia solicitud pendiente. Si es un retiro, se le devuelve el dinero.
export async function cancelOwn(userId: string, id: string) {
  if (!UUID.test(id)) throw new CashierError("Solicitud inválida");

  await runInTransaction(async (tx) => {
    const r = await lockRequest(tx, id);
    if (!r || r.userId !== userId) throw new CashierError("Solicitud inexistente");
    if (r.status !== "pending") throw new CashierError("La solicitud ya fue resuelta");

    if (r.kind === "withdrawal") {
      await credit({
        userId,
        type: "withdrawal_refund",
        amount: r.amount,
        reference: `cash:${r.id}:refund`,
        meta: { requestId: r.id, by: "player" },
        tx,
      });
    }
    await setStatus(tx, r.id, "cancelled", null, userId);
  });
}

// El administrador aprueba o rechaza.
// Depósito aprobado: se acredita. Retiro rechazado: se devuelve. Retiro aprobado: queda pagado.
export async function resolveRequest(adminId: string, id: string, decision: unknown, noteRaw: unknown) {
  if (!UUID.test(id)) throw new CashierError("Solicitud inválida");
  if (decision !== "approve" && decision !== "reject") throw new CashierError("Decisión inválida");
  const note = String(noteRaw ?? "").trim().slice(0, 200);
  if (decision === "reject" && note.length < 3) {
    throw new CashierError("Indica el motivo del rechazo (mínimo 3 caracteres)");
  }

  await runInTransaction(async (tx) => {
    const r = await lockRequest(tx, id);
    if (!r) throw new CashierError("Solicitud inexistente");
    if (r.status !== "pending") throw new CashierError("La solicitud ya fue resuelta");

    if (r.kind === "deposit" && decision === "approve") {
      await credit({
        userId: r.userId,
        type: "deposit",
        amount: r.amount,
        reference: `cash:${r.id}:deposit`,
        meta: { requestId: r.id, method: r.method, by: adminId },
        tx,
      });
    }
    if (r.kind === "withdrawal" && decision === "reject") {
      await credit({
        userId: r.userId,
        type: "withdrawal_refund",
        amount: r.amount,
        reference: `cash:${r.id}:refund`,
        meta: { requestId: r.id, by: adminId },
        tx,
      });
    }

    await setStatus(tx, r.id, decision === "approve" ? "approved" : "rejected", note || null, adminId);
    await recordAdminAction(tx, {
      actor: adminId,
      action: decision === "approve" ? "cash_approve" : "cash_reject",
      targetId: r.id,
      details: { kind: r.kind, amount: r.amount, userId: r.userId, note: note || null },
    });
  });
}
