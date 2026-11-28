import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import {
  CashierError,
  cancelOwn,
  refCode,
  requestDeposit,
  requestWithdrawal,
} from "@/modules/cashier/cashier.service";
import { InsufficientFundsError, InvalidAmountError } from "@/modules/wallet/wallet.service";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const userId = session.user.id;

  try {
    if (body?.action === "deposit") {
      const r = await requestDeposit(userId, body);
      return NextResponse.json({ ok: true, reference: refCode(r.request.id), duplicated: r.duplicated });
    }
    if (body?.action === "withdraw") {
      const r = await requestWithdrawal(userId, body);
      return NextResponse.json({ ok: true, reference: refCode(r.request.id), duplicated: r.duplicated });
    }
    if (body?.action === "cancel") {
      await cancelOwn(userId, String(body.id ?? ""));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
  } catch (error) {
    if (
      error instanceof CashierError ||
      error instanceof InsufficientFundsError ||
      error instanceof InvalidAmountError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // Un error inesperado no se silencia
  }
}
