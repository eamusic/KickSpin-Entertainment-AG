import { and, asc, eq, gt, inArray, max, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { sportsEvent, sportsOdds } from "./sportsbook.schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function runInTransaction<T>(fn: (tx: Tx) => Promise<T>) {
  return db.transaction(fn);
}

export async function getLastOddsUpdate(sportKey: string) {
  const [row] = await db
    .select({ last: max(sportsEvent.oddsUpdatedAt) })
    .from(sportsEvent)
    .where(eq(sportsEvent.sportKey, sportKey));
  return row?.last ?? null;
}

export async function upsertEvent(tx: Tx, values: typeof sportsEvent.$inferInsert) {
  const [row] = await tx
    .insert(sportsEvent)
    .values({ ...values, oddsUpdatedAt: new Date() })
    .onConflictDoUpdate({
      target: sportsEvent.externalId,
      set: {
        homeTeam: values.homeTeam,
        awayTeam: values.awayTeam,
        commenceTime: values.commenceTime,
        leagueTitle: values.leagueTitle,
        oddsUpdatedAt: new Date(),
      },
    })
    .returning();
  return row;
}

export async function upsertOdds(tx: Tx, rows: (typeof sportsOdds.$inferInsert)[]) {
  if (rows.length === 0) return;
  await tx
    .insert(sportsOdds)
    .values(rows)
    .onConflictDoUpdate({
      target: [sportsOdds.eventId, sportsOdds.market, sportsOdds.outcome],
      set: { oddsMilli: sql`excluded.odds_milli`, updatedAt: new Date() },
    });
}

export async function listUpcoming(limit: number) {
  const events = await db
    .select()
    .from(sportsEvent)
    .where(and(gt(sportsEvent.commenceTime, new Date()), eq(sportsEvent.status, "upcoming")))
    .orderBy(asc(sportsEvent.commenceTime))
    .limit(limit);
  if (events.length === 0) return { events, odds: [] };

  const odds = await db
    .select()
    .from(sportsOdds)
    .where(
      inArray(
        sportsOdds.eventId,
        events.map((e) => e.id),
      ),
    );
  return { events, odds };
}

export async function listByIds(ids: string[]) {
  if (ids.length === 0) return { events: [], odds: [] };
  const events = await db.select().from(sportsEvent).where(inArray(sportsEvent.id, ids));
  const odds = await db.select().from(sportsOdds).where(inArray(sportsOdds.eventId, ids));
  return { events, odds };
}
