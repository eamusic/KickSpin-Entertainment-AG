import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { casinoRound } from "./casino.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

// Devuelve la ronda nueva, o undefined si ya existía (misma ronda del mismo proveedor)
export async function insertRound(tx: Tx, values: typeof casinoRound.$inferInsert) {
  const rows = await tx
    .insert(casinoRound)
    .values(values)
    .onConflictDoNothing({ target: [casinoRound.provider, casinoRound.providerRoundId] })
    .returning();
  return rows[0];
}

// Bloquea la ronda hasta que termine la transacción
export async function findRoundForUpdate(tx: Tx, provider: string, providerRoundId: string) {
  const rows = await tx
    .select()
    .from(casinoRound)
    .where(
      and(eq(casinoRound.provider, provider), eq(casinoRound.providerRoundId, providerRoundId)),
    )
    .for("update");
  return rows[0];
}

export async function markSettled(tx: Tx, id: string, winAmount: number) {
  const rows = await tx
    .update(casinoRound)
    .set({ status: "settled", winAmount, settledAt: new Date() })
    .where(eq(casinoRound.id, id))
    .returning();
  return rows[0];
}

export async function markRolledBack(tx: Tx, id: string) {
  const rows = await tx
    .update(casinoRound)
    .set({ status: "rolled_back", settledAt: new Date() })
    .where(eq(casinoRound.id, id))
    .returning();
  return rows[0];
}

// Momento de la última ronda del jugador en un juego (para el ritmo mínimo de giro)
export async function lastRoundAt(userId: string, gameId: string) {
  const rows = await db
    .select({ createdAt: casinoRound.createdAt })
    .from(casinoRound)
    .where(and(eq(casinoRound.userId, userId), eq(casinoRound.gameId, gameId)))
    .orderBy(desc(casinoRound.createdAt))
    .limit(1);
  return rows[0]?.createdAt ?? null;
}
