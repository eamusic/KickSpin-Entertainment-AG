import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "../accounts/auth-schema";

// Una fila por ronda de juego. Los montos van en centavos.
export const casinoRound = pgTable(
  "casino_round",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    providerRoundId: text("provider_round_id").notNull(),
    gameId: text("game_id").notNull(),
    status: text("status").notNull().default("open"),
    betAmount: bigint("bet_amount", { mode: "number" }).notNull(),
    winAmount: bigint("win_amount", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("casino_round_provider_round_uq").on(t.provider, t.providerRoundId),
    index("casino_round_user_created_idx").on(t.userId, t.createdAt),
    check("casino_round_status_valido", sql`${t.status} in ('open','settled','rolled_back')`),
  ],
);
