import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { user } from "../accounts/auth-schema";
import { cashRequest } from "./cashier.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

export async function insertRequest(tx: Tx, values: typeof cashRequest.$inferInsert) {
  const rows = await tx
    .insert(cashRequest)
    .values(values)
    .onConflictDoNothing({ target: [cashRequest.userId, cashRequest.requestId] })
    .returning();
  return rows[0];
}

export async function findByClientRequest(tx: Tx, userId: string, requestId: string) {
  const rows = await tx
    .select()
    .from(cashRequest)
    .where(and(eq(cashRequest.userId, userId), eq(cashRequest.requestId, requestId)));
  return rows[0];
}

// Bloquea la solicitud hasta que termine la transacción
export async function lockRequest(tx: Tx, id: string) {
  const rows = await tx.select().from(cashRequest).where(eq(cashRequest.id, id)).for("update");
  return rows[0];
}

export async function countPending(tx: Tx, userId: string, kind: string) {
  const [row] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(cashRequest)
    .where(
      and(eq(cashRequest.userId, userId), eq(cashRequest.kind, kind), eq(cashRequest.status, "pending")),
    );
  return row?.n ?? 0;
}

export async function setStatus(
  tx: Tx,
  id: string,
  status: "approved" | "rejected" | "cancelled",
  adminNote: string | null,
  resolvedBy: string,
) {
  await tx
    .update(cashRequest)
    .set({ status, adminNote, resolvedBy, resolvedAt: new Date() })
    .where(eq(cashRequest.id, id));
}

export async function listByUser(userId: string, limit: number) {
  return db
    .select()
    .from(cashRequest)
    .where(eq(cashRequest.userId, userId))
    .orderBy(desc(cashRequest.createdAt))
    .limit(limit);
}

export async function listForAdmin(status: string | null, limit: number) {
  return db
    .select({
      id: cashRequest.id,
      kind: cashRequest.kind,
      amount: cashRequest.amount,
      method: cashRequest.method,
      details: cashRequest.details,
      status: cashRequest.status,
      adminNote: cashRequest.adminNote,
      createdAt: cashRequest.createdAt,
      userName: user.name,
      userEmail: user.email,
    })
    .from(cashRequest)
    .innerJoin(user, eq(user.id, cashRequest.userId))
    .where(status ? eq(cashRequest.status, status) : undefined)
    .orderBy(desc(cashRequest.createdAt))
    .limit(limit);
}
