import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { FxError, setRate } from "@/modules/wallet/fx.service";

export async function PATCH(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await req.json().catch(() => null);
  try {
    await setRate(session.user.id, body?.currency, body?.value);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof FxError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
