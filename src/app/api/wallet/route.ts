import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import { getWalletSummary } from "@/modules/wallet/wallet.service";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const summary = await getWalletSummary(session.user.id);
  return NextResponse.json(summary);
}
