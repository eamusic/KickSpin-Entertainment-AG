import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "../accounts/auth-schema";
import { sportsEvent } from "../sportsbook/sportsbook.schema";

// Montos en centavos; cuotas en milésimas (1850 = 1,85).
export const betTicket = pgTable(
  "bet_ticket",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    // Identificador enviado por el cliente: evita cobrar dos veces el mismo envío
    requestId: text("request_id").notNull(),
    type: text("type").notNull(),
    stake: bigint("stake", { mode: "number" }).notNull(),
    totalOddsMilli: bigint("total_odds_milli", { mode: "number" }).notNull(),
    potentialPayout: bigint("potential_payout", { mode: "number" }).notNull(),
    payout: bigint("payout", { mode: "number" }).notNull().default(0),
    status: text("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("bet_ticket_user_request_uq").on(t.userId, t.requestId),
    index("bet_ticket_user_created_idx").on(t.userId, t.createdAt),
    index("bet_ticket_status_idx").on(t.status),
    check("bet_ticket_type_valido", sql`${t.type} in ('single','combo')`),
    check("bet_ticket_status_valido", sql`${t.status} in ('open','won','lost','void')`),
    check("bet_ticket_stake_positivo", sql`${t.stake} > 0`),
  ],
);

export const betLeg = pgTable(
  "bet_leg",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => betTicket.id, { onDelete: "restrict" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => sportsEvent.id, { onDelete: "restrict" }),
    market: text("market").notNull(),
    outcome: text("outcome").notNull(),
    // Cuota ofrecida en el momento de apostar. No cambia nunca.
    oddsMilli: integer("odds_milli").notNull(),
    status: text("status").notNull().default("open"),
  },
  (t) => [
    index("bet_leg_ticket_idx").on(t.ticketId),
    index("bet_leg_event_idx").on(t.eventId),
    check("bet_leg_status_valido", sql`${t.status} in ('open','won','lost','void')`),
  ],
);
