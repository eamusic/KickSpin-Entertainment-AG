import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "../accounts/auth-schema";

// Montos en centavos (enteros). Nunca decimales. Una billetera por usuario y moneda.
export const wallet = pgTable(
  "wallet",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    currency: text("currency").notNull().default("EUR"),
    balance: bigint("balance", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("wallet_user_currency_uq").on(t.userId, t.currency),
    check("wallet_balance_no_negativo", sql`${t.balance} >= 0`),
    check("wallet_moneda_valida", sql`${t.currency} in ('EUR','CHF','USD')`),
  ],
);

// Libro de movimientos: solo se añade, nunca se edita ni se borra.
export const ledgerEntry = pgTable(
  "ledger_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallet.id, { onDelete: "restrict" }),
    type: text("type").notNull(),
    // Positivo = entra dinero, negativo = sale
    amount: bigint("amount", { mode: "number" }).notNull(),
    balanceAfter: bigint("balance_after", { mode: "number" }).notNull(),
    // Clave de idempotencia: el mismo movimiento no se aplica dos veces
    reference: text("reference").notNull(),
    meta: jsonb("meta"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ledger_wallet_reference_uq").on(t.walletId, t.reference),
    index("ledger_wallet_created_idx").on(t.walletId, t.createdAt),
    check("ledger_amount_no_cero", sql`${t.amount} <> 0`),
  ],
);
