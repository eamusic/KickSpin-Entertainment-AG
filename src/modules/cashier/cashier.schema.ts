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

// Solicitudes de depósito y de retiro. Montos en centavos de euro.
export const cashRequest = pgTable(
  "cash_request",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    // Identificador enviado por el cliente: evita duplicar la misma solicitud
    requestId: text("request_id").notNull(),
    kind: text("kind").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    method: text("method").notNull(),
    // Retiro: dónde pagar (cuenta o punto de pago)
    details: text("details"),
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    resolvedBy: text("resolved_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("cash_request_user_request_uq").on(t.userId, t.requestId),
    index("cash_request_status_idx").on(t.status, t.createdAt),
    index("cash_request_user_idx").on(t.userId, t.createdAt),
    check("cash_request_kind_valido", sql`${t.kind} in ('deposit','withdrawal')`),
    check("cash_request_status_valido", sql`${t.status} in ('pending','approved','rejected','cancelled')`),
    check("cash_request_monto_positivo", sql`${t.amount} > 0`),
  ],
);
