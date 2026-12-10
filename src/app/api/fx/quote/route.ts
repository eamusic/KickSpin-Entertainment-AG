import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import { FxError, quote } from "@/modules/wallet/fx.service";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const q = new URL(req.url).searchParams;
  try {
    return NextResponse.json(await quote(q.get("from"), q.get("to"), q.get("amount")));
  } catch (error) {
    if (error instanceof FxError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
