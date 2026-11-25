import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import type { Currency } from "./currency";
import { ledgerEntry, wallet } from "./wallet.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

export async function ensureWallet(tx: Tx, userId: string, currency: Currency) {
  await tx
    .insert(wallet)
    .values({ userId, currency })
    .onConflictDoNothing({ target: [wallet.userId, wallet.currency] });
}

// Bloquea la fila de la billetera hasta que termine la transacción
export async function lockWallet(tx: Tx, userId: string, currency: Currency) {
  const [row] = await tx
    .select()
    .from(wallet)
    .where(and(eq(wallet.userId, userId), eq(wallet.currency, currency)))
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

export async function getWallet(userId: string, currency: Currency) {
  const [row] = await db
    .select()
    .from(wallet)
    .where(and(eq(wallet.userId, userId), eq(wallet.currency, currency)));
  return row;
}

export async function listWallets(userId: string) {
  return db.select().from(wallet).where(eq(wallet.userId, userId));
}

export async function listEntriesByUser(userId: string, currency: Currency, limit: number) {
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
    .where(and(eq(wallet.userId, userId), eq(wallet.currency, currency)))
    .orderBy(desc(ledgerEntry.createdAt), desc(ledgerEntry.id))
    .limit(limit);
}
