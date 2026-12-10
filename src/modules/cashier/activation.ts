import { and, eq, sql } from "drizzle-orm";
import { isDemo } from "../demo/demo";
import type { Tx } from "../wallet/wallet.repository";
import { cashRequest } from "./cashier.schema";

// Primer depósito exigido para poder apostar, en centavos de euro. 0 o vacío = sin regla.
export function activationRequiredCents() {
  const n = Number(process.env.ACTIVATION_MIN_EUR ?? "500");
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100);
}

// En demo los usuarios reciben dinero de prueba sin depositar: la regla no se aplica,
// salvo que se active expresamente para poder probarla.
export function activationEnforced() {
  if (activationRequiredCents() === 0) return false;
  if (isDemo() && process.env.ACTIVATION_ENFORCE_IN_DEMO !== "true") return false;
  return true;
}

// Suma de depósitos aprobados por la caja (los únicos movimientos "deposit")
export async function approvedDepositsTotal(tx: Tx, userId: string) {
  const [row] = await tx
    .select({ total: sql<string>`coalesce(sum(${cashRequest.amount}), 0)` })
    .from(cashRequest)
    .where(
      and(eq(cashRequest.userId, userId), eq(cashRequest.kind, "deposit"), eq(cashRequest.status, "approved")),
    );
  return Number(row?.total ?? 0);
}

// null = cuenta activa. Si no, cuánto se exige y cuánto lleva acreditado.
export async function activationShortfall(tx: Tx, userId: string) {
  if (!activationEnforced()) return null;
  const required = activationRequiredCents();
  const credited = await approvedDepositsTotal(tx, userId);
  return credited >= required ? null : { required, credited };
}
