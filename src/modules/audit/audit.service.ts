import { db } from "@/server/db";
import { adminAudit } from "./audit.schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function recordAdminAction(
  tx: Tx,
  e: { actor: string; action: string; targetId?: string; details?: Record<string, unknown> },
) {
  await tx.insert(adminAudit).values({
    actor: e.actor,
    action: e.action,
    targetId: e.targetId ?? null,
    details: e.details ?? null,
  });
}
