import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const sportsEvent = pgTable(
  "sports_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    externalId: text("external_id").notNull().unique(),
    sportKey: text("sport_key").notNull(),
    leagueTitle: text("league_title").notNull(),
    homeTeam: text("home_team").notNull(),
    awayTeam: text("away_team").notNull(),
    commenceTime: timestamp("commence_time", { withTimezone: true }).notNull(),
    status: text("status").notNull().default("upcoming"),
    oddsUpdatedAt: timestamp("odds_updated_at", { withTimezone: true }),
    resultOutcome: text("result_outcome"),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("sports_event_sport_time_idx").on(t.sportKey, t.commenceTime),
    check(
      "sports_event_status_valido",
      sql`${t.status} in ('upcoming','live','finished','cancelled')`,
    ),
  ],
);

// Cuota de consenso del proveedor, en milésimas (1850 = 1,85). Enteros, nunca decimales.
export const sportsOdds = pgTable(
  "sports_odds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => sportsEvent.id, { onDelete: "cascade" }),
    market: text("market").notNull().default("h2h"),
    outcome: text("outcome").notNull(),
    oddsMilli: integer("odds_milli").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("sports_odds_event_market_outcome_uq").on(t.eventId, t.market, t.outcome),
    check("sports_odds_mayor_a_uno", sql`${t.oddsMilli} > 1000`),
  ],
);
