import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import {
  ResponsibleGamingError,
  excludeSelf,
  getPlayerState,
  setDailyLimit,
} from "@/modules/responsible/responsible.service";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json(await getPlayerState(session.user.id));
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const userId = session.user.id;

  try {
    if (body?.action === "set_limit") {
      return NextResponse.json(await setDailyLimit(userId, Number(body.dailyStakeLimit)));
    }
    if (body?.action === "exclude") {
      return NextResponse.json(await excludeSelf(userId, body.period));
    }
    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (error) {
    if (error instanceof ResponsibleGamingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
