import { desc, eq, and } from "drizzle-orm";
import { db } from "@/server/db";
import { ledgerEntry, wallet } from "./wallet.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

export async function ensureWallet(tx: Tx, userId: string) {
  await tx
    .insert(wallet)
    .values({ userId })
    .onConflictDoNothing({ target: wallet.userId });
}

// Bloquea la fila de la billetera hasta que termine la transacción
export async function lockWallet(tx: Tx, userId: string) {
  const [row] = await tx
    .select()
    .from(wallet)
    .where(eq(wallet.userId, userId))
    .for("update");
  return row;
}

export async function findEntryByReference(
  tx: Tx,
  walletId: string,
  reference: string,
) {
  const [row] = await tx
    .select()
    .from(ledgerEntry)
    .where(
      and(eq(ledgerEntry.walletId, walletId), eq(ledgerEntry.reference, reference)),
    );
  return row;
}

export async function setBalance(tx: Tx, walletId: string, balance: number) {
  await tx.update(wallet).set({ balance }).where(eq(wallet.id, walletId));
}

export async function insertEntry(
  tx: Tx,
  values: typeof ledgerEntry.$inferInsert,
) {
  const [row] = await tx.insert(ledgerEntry).values(values).returning();
  return row;
}

export async function getWalletByUser(userId: string) {
  const [row] = await db.select().from(wallet).where(eq(wallet.userId, userId));
  return row;
}

export async function listEntriesByUser(userId: string, limit: number) {
  return db
    .select({
      id: ledgerEntry.id,
      type: ledgerEntry.type,
      amount: ledgerEntry.amount,
      balanceAfter: ledgerEntry.balanceAfter,
      createdAt: ledgerEntry.createdAt,
    })
    .from(ledgerEntry)
    .innerJoin(wallet, eq(ledgerEntry.walletId, wallet.id))
    .where(eq(wallet.userId, userId))
    .orderBy(desc(ledgerEntry.createdAt), desc(ledgerEntry.id))
    .limit(limit);
}
