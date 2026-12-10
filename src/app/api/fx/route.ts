import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import { FxError, exchange } from "@/modules/wallet/fx.service";
import { InsufficientFundsError, InvalidAmountError } from "@/modules/wallet/wallet.service";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  try {
    const result = await exchange(session.user.id, {
      requestId: body?.requestId,
      from: body?.from,
      to: body?.to,
      amount: body?.amount,
      minReceive: body?.minReceive,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof FxError || error instanceof InsufficientFundsError || error instanceof InvalidAmountError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // un error inesperado no se silencia
  }
}
