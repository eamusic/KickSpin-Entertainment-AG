import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { CashierError, resolveRequest } from "@/modules/cashier/cashier.service";
import { InsufficientFundsError, InvalidAmountError } from "@/modules/wallet/wallet.service";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => null);

  try {
    await resolveRequest(session.user.id, id, body?.decision, body?.note);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (
      error instanceof CashierError ||
      error instanceof InsufficientFundsError ||
      error instanceof InvalidAmountError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
