import { recordAdminAction } from "../audit/audit.service";
import { formatMoney } from "@/lib/money";
import { activationShortfall } from "../cashier/activation";
import { lockUserWallet } from "../wallet/wallet.service";
import {
  getLimits,
  runInTransaction,
  sumStakesSince,
  upsertLimits,
  type Tx,
} from "./responsible.repository";
import type { playerLimits } from "./responsible.schema";

export class ResponsibleGamingError extends Error {}

const DAY_MS = 86_400_000;
const MIN_LIMIT = 100; // €1 (centavos)
const FOREVER = new Date("9999-12-31T00:00:00Z");
export const EXCLUSION_DAYS = [1, 7, 30, 180] as const;

type Row = typeof playerLimits.$inferSelect;

function maxLimit() {
  const n = Number(process.env.DAILY_STAKE_LIMIT_MAX ?? "500000");
  return Number.isSafeInteger(n) && n > 0 ? n : 500_000;
}

function coolingMs() {
  const h = Number(process.env.LIMIT_COOLING_HOURS ?? "24");
  return (Number.isFinite(h) && h >= 0 ? h : 24) * 3_600_000;
}

// Límite propio vigente: si el aumento pendiente ya cumplió su espera, ese es el vigente
function ownLimitNow(row: Row | undefined, now: number): number | null {
  if (!row) return null;
  if (
    row.pendingDailyStakeLimit != null &&
    row.pendingAppliesAt &&
    row.pendingAppliesAt.getTime() <= now
  ) {
    return row.pendingDailyStakeLimit;
  }
  return row.dailyStakeLimit;
}

function effectiveLimit(row: Row | undefined, now: number) {
  return Math.min(ownLimitNow(row, now) ?? maxLimit(), maxLimit());
}

function activeExclusion(row: Row | undefined, now: number) {
  return row?.excludedUntil && row.excludedUntil.getTime() > now ? row.excludedUntil : null;
}

async function stateInTx(tx: Tx, userId: string) {
  const now = Date.now();
  const row = await getLimits(tx, userId);
  const used = await sumStakesSince(tx, userId, new Date(now - DAY_MS));
  const pendingOpen =
    row?.pendingDailyStakeLimit != null && row.pendingAppliesAt && row.pendingAppliesAt.getTime() > now;
  return {
    effectiveLimit: effectiveLimit(row, now),
    platformMax: maxLimit(),
    usedLast24h: used,
    pendingLimit: pendingOpen ? row!.pendingDailyStakeLimit : null,
    pendingAppliesAt: pendingOpen ? row!.pendingAppliesAt : null,
    excludedUntil: activeExclusion(row, now),
  };
}

export function getPlayerState(userId: string) {
  return runInTransaction((tx) => stateInTx(tx, userId));
}

// Se llama dentro de la transacción de cada apuesta, justo antes de descontar el saldo
export async function assertCanWager(tx: Tx, userId: string, amount: number) {
  await lockUserWallet(tx, userId); // serializa las apuestas del mismo jugador
  const now = Date.now();
  const row = await getLimits(tx, userId);

  const excluded = activeExclusion(row, now);
  if (excluded) {
    const hasta =
      excluded.getFullYear() >= 9000 ? "de forma permanente" : `hasta ${excluded.toLocaleString("es-ES")}`;
    throw new ResponsibleGamingError(`Tu cuenta está autoexcluida ${hasta}. No puedes apostar ni jugar.`);
  }

  // Primer depósito exigido para activar la cuenta (no aplica en demo salvo configuración)
  const shortfall = await activationShortfall(tx, userId);
  if (shortfall) {
    throw new ResponsibleGamingError(
      `Para apostar debes acreditar al menos ${formatMoney(shortfall.required)} en depósitos aprobados. Llevas ${formatMoney(shortfall.credited)}.`,
    );
  }

  const limit = effectiveLimit(row, now);
  const used = await sumStakesSince(tx, userId, new Date(now - DAY_MS));
  if (used + amount > limit) {
    throw new ResponsibleGamingError("Con esta apuesta superarías tu límite diario de apuestas.");
  }
}

export function setDailyLimit(userId: string, newLimit: number) {
  if (!Number.isSafeInteger(newLimit) || newLimit < MIN_LIMIT || newLimit > maxLimit()) {
    throw new ResponsibleGamingError("El límite debe estar entre €1 y el máximo de la plataforma");
  }

  return runInTransaction(async (tx) => {
    await lockUserWallet(tx, userId);
    const now = Date.now();
    const row = await getLimits(tx, userId);
    const current = effectiveLimit(row, now);

    if (newLimit <= current) {
      // Bajar el límite se aplica al instante y cancela cualquier aumento pendiente
      await upsertLimits(tx, userId, {
        dailyStakeLimit: newLimit,
        pendingDailyStakeLimit: null,
        pendingAppliesAt: null,
        excludedUntil: row?.excludedUntil ?? null,
      });
      await recordAdminAction(tx, { actor: userId, action: "limit_decrease", details: { from: current, to: newLimit } });
    } else {
      // Subirlo espera el periodo de enfriamiento
      const appliesAt = new Date(now + coolingMs());
      await upsertLimits(tx, userId, {
        dailyStakeLimit: ownLimitNow(row, now) ?? current,
        pendingDailyStakeLimit: newLimit,
        pendingAppliesAt: appliesAt,
        excludedUntil: row?.excludedUntil ?? null,
      });
      await recordAdminAction(tx, {
        actor: userId,
        action: "limit_increase_requested",
        details: { from: current, to: newLimit, appliesAt },
      });
    }
    return stateInTx(tx, userId);
  });
}

export function excludeSelf(userId: string, period: unknown) {
  let until: Date;
  if (period === "forever") {
    until = FOREVER;
  } else if (EXCLUSION_DAYS.includes(period as (typeof EXCLUSION_DAYS)[number])) {
    until = new Date(Date.now() + (period as number) * DAY_MS);
  } else {
    throw new ResponsibleGamingError("Periodo de autoexclusión inválido");
  }

  return runInTransaction(async (tx) => {
    await lockUserWallet(tx, userId);
    const row = await getLimits(tx, userId);
    // Nunca se acorta una exclusión vigente
    if (row?.excludedUntil && row.excludedUntil.getTime() > until.getTime()) {
      until = row.excludedUntil;
    }
    await upsertLimits(tx, userId, {
      dailyStakeLimit: row?.dailyStakeLimit ?? null,
      pendingDailyStakeLimit: row?.pendingDailyStakeLimit ?? null,
      pendingAppliesAt: row?.pendingAppliesAt ?? null,
      excludedUntil: until,
    });
    await recordAdminAction(tx, { actor: userId, action: "self_exclusion", details: { until } });
    return stateInTx(tx, userId);
  });
}
