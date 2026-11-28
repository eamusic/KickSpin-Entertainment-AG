import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { BASE_CURRENCY } from "../wallet/currency";
import { ledgerEntry, wallet } from "../wallet/wallet.schema";
import { playerLimits } from "./responsible.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

export async function getLimits(tx: Tx, userId: string) {
  const rows = await tx.select().from(playerLimits).where(eq(playerLimits.userId, userId));
  return rows[0];
}

export async function upsertLimits(
  tx: Tx,
  userId: string,
  values: Omit<typeof playerLimits.$inferInsert, "userId">,
) {
  await tx
    .insert(playerLimits)
    .values({ userId, ...values })
    .onConflictDoUpdate({
      target: playerLimits.userId,
      set: { ...values, updatedAt: new Date() },
    });
}

// Apostado en euros desde "since" (apuestas deportivas y de casino), en centavos
export async function sumStakesSince(tx: Tx, userId: string, since: Date) {
  const [row] = await tx
    .select({ total: sql<string>`coalesce(sum(-${ledgerEntry.amount}), 0)` })
    .from(ledgerEntry)
    .innerJoin(wallet, eq(ledgerEntry.walletId, wallet.id))
    .where(
      and(
        eq(wallet.userId, userId),
        eq(wallet.currency, BASE_CURRENCY),
        inArray(ledgerEntry.type, ["bet_stake", "casino_bet"]),
        gt(ledgerEntry.createdAt, since),
      ),
    );
  return Number(row?.total ?? 0);
}
