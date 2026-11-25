import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "../accounts/auth-schema";

// Montos en centavos de euro
export const playerLimits = pgTable(
  "player_limits",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "restrict" }),
    dailyStakeLimit: bigint("daily_stake_limit", { mode: "number" }),
    // Un aumento de límite espera el periodo de enfriamiento antes de aplicarse
    pendingDailyStakeLimit: bigint("pending_daily_stake_limit", { mode: "number" }),
    pendingAppliesAt: timestamp("pending_applies_at", { withTimezone: true }),
    excludedUntil: timestamp("excluded_until", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("player_limits_limite_positivo", sql`${t.dailyStakeLimit} is null or ${t.dailyStakeLimit} > 0`),
  ],
);
