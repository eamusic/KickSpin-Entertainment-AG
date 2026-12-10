import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Unidades de la moneda por 1 EUR, en millonésimas (0,93 -> 930000). El euro es el pivote.
export const fxRate = pgTable(
  "fx_rate",
  {
    currency: text("currency").primaryKey(),
    perEurPpm: bigint("per_eur_ppm", { mode: "number" }).notNull(),
    updatedBy: text("updated_by"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("fx_rate_moneda_valida", sql`${t.currency} in ('CHF','USD')`),
    check("fx_rate_positiva", sql`${t.perEurPpm} > 0`),
  ],
);
