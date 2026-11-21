import { and, asc, eq, lt } from "drizzle-orm";
import { db } from "@/server/db";
import { sportsEvent } from "../sportsbook/sportsbook.schema";
import { betLeg, betTicket } from "./bets.schema";
import type { Tx } from "./bets.repository";

export async function lockEvent(tx: Tx, eventId: string) {
  const rows = await tx.select().from(sportsEvent).where(eq(sportsEvent.id, eventId)).for("update");
  return rows[0];
}

export async function finishEvent(
  tx: Tx,
  eventId: string,
  status: "finished" | "cancelled",
  resultOutcome: string | null,
) {
  await tx
    .update(sportsEvent)
    .set({ status, resultOutcome, finishedAt: new Date() })
    .where(eq(sportsEvent.id, eventId));
}

export async function openLegsOfEvent(tx: Tx, eventId: string) {
  return tx
    .select()
    .from(betLeg)
    .where(and(eq(betLeg.eventId, eventId), eq(betLeg.status, "open")));
}

export async function setLegStatus(tx: Tx, legId: string, status: "won" | "lost" | "void") {
  await tx.update(betLeg).set({ status }).where(eq(betLeg.id, legId));
}

export async function lockTicket(tx: Tx, ticketId: string) {
  const rows = await tx.select().from(betTicket).where(eq(betTicket.id, ticketId)).for("update");
  return rows[0];
}

export async function legsOfTicket(tx: Tx, ticketId: string) {
  return tx.select().from(betLeg).where(eq(betLeg.ticketId, ticketId));
}

export async function closeTicket(
  tx: Tx,
  ticketId: string,
  status: "won" | "lost" | "void",
  payout: number,
) {
  await tx
    .update(betTicket)
    .set({ status, payout, settledAt: new Date() })
    .where(eq(betTicket.id, ticketId));
}

// Partidos que ya empezaron y todavía tienen selecciones abiertas
export async function listPendingEvents() {
  return db
    .selectDistinct({
      id: sportsEvent.id,
      externalId: sportsEvent.externalId,
      sportKey: sportsEvent.sportKey,
      leagueTitle: sportsEvent.leagueTitle,
      homeTeam: sportsEvent.homeTeam,
      awayTeam: sportsEvent.awayTeam,
      commenceTime: sportsEvent.commenceTime,
    })
    .from(sportsEvent)
    .innerJoin(betLeg, eq(betLeg.eventId, sportsEvent.id))
    .where(and(eq(betLeg.status, "open"), lt(sportsEvent.commenceTime, new Date())))
    .orderBy(asc(sportsEvent.commenceTime));
}
