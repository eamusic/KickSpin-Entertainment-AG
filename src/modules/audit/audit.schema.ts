import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const adminAudit = pgTable(
  "admin_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Id del administrador, o "system" si fue automático
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    targetId: text("target_id"),
    details: jsonb("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_audit_created_idx").on(t.createdAt)],
);
