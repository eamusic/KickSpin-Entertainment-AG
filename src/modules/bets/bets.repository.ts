import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/server/db";
import { sportsEvent } from "../sportsbook/sportsbook.schema";
import { betLeg, betTicket } from "./bets.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

// Devuelve undefined si ese requestId ya existía para ese usuario
export async function insertTicket(tx: Tx, values: typeof betTicket.$inferInsert) {
  const rows = await tx
    .insert(betTicket)
    .values(values)
    .onConflictDoNothing({ target: [betTicket.userId, betTicket.requestId] })
    .returning();
  return rows[0];
}

export async function findTicketByRequest(tx: Tx, userId: string, requestId: string) {
  const rows = await tx
    .select()
    .from(betTicket)
    .where(and(eq(betTicket.userId, userId), eq(betTicket.requestId, requestId)));
  return rows[0];
}

export async function insertLegs(tx: Tx, rows: (typeof betLeg.$inferInsert)[]) {
  await tx.insert(betLeg).values(rows);
}

export async function listTicketsByUser(userId: string, limit: number) {
  const tickets = await db
    .select()
    .from(betTicket)
    .where(eq(betTicket.userId, userId))
    .orderBy(desc(betTicket.createdAt))
    .limit(limit);
  if (tickets.length === 0) return [];

  const legs = await db
    .select({
      ticketId: betLeg.ticketId,
      outcome: betLeg.outcome,
      oddsMilli: betLeg.oddsMilli,
      status: betLeg.status,
      homeTeam: sportsEvent.homeTeam,
      awayTeam: sportsEvent.awayTeam,
    })
    .from(betLeg)
    .innerJoin(sportsEvent, eq(betLeg.eventId, sportsEvent.id))
    .where(inArray(betLeg.ticketId, tickets.map((t) => t.id)));

  return tickets.map((t) => ({ ...t, legs: legs.filter((l) => l.ticketId === t.id) }));
}
