import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { SettlementError, settleEvent } from "@/modules/bets/settlement.service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const eventId = String(body?.eventId ?? "");
  if (!UUID.test(eventId)) {
    return NextResponse.json({ error: "eventId inválido" }, { status: 400 });
  }

  let resolution;
  if (body?.void === true) {
    resolution = { kind: "void" as const };
  } else if (typeof body?.outcome === "string" && body.outcome.trim()) {
    resolution = { kind: "result" as const, outcome: body.outcome };
  } else {
    return NextResponse.json({ error: "Falta outcome o void" }, { status: 400 });
  }

  try {
    return NextResponse.json(await settleEvent(eventId, resolution, session.user.id));
  } catch (error) {
    if (error instanceof SettlementError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
