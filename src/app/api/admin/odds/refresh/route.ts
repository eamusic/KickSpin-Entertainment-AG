import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { OddsConfigError, OddsProviderError } from "@/modules/sportsbook/odds-provider";
import { refreshOdds } from "@/modules/sportsbook/sportsbook.service";

export async function POST(req: Request) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const sportKey = String(body?.sportKey ?? "");
  if (!/^[a-z0-9_]{3,80}$/.test(sportKey)) {
    return NextResponse.json({ error: "sportKey inválido" }, { status: 400 });
  }
  try {
    const result = await refreshOdds(sportKey, { force: body?.force === true });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof OddsConfigError || error instanceof OddsProviderError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    throw error;
  }
}
