import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { OddsConfigError, OddsProviderError } from "@/modules/sportsbook/odds-provider";
import { runAutoSettlement } from "@/modules/bets/settlement.service";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const sportKey = typeof body?.sportKey === "string" ? body.sportKey : undefined;
  if (sportKey && !/^[a-z0-9_]{3,80}$/.test(sportKey)) {
    return NextResponse.json({ error: "sportKey inválido" }, { status: 400 });
  }

  try {
    return NextResponse.json(await runAutoSettlement(session.user.id, sportKey));
  } catch (error) {
    if (error instanceof OddsConfigError || error instanceof OddsProviderError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    throw error;
  }
}
