import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import {
  credit,
  debit,
  getWalletSummary,
  InsufficientFundsError,
  InvalidAmountError,
  testMovementsEnabled,
} from "@/modules/wallet/wallet.service";

export async function POST(req: Request) {
  if (!testMovementsEnabled()) {
    return NextResponse.json({ error: "No disponible" }, { status: 404 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const direction = body?.direction;
  const amount = Number(body?.amount);
  if (direction !== "credit" && direction !== "debit") {
    return NextResponse.json({ error: "direction inválido" }, { status: 400 });
  }

  const userId = session.user.id;
  const reference = `test:${randomUUID()}`;

  try {
    if (direction === "credit") {
      await credit({ userId, type: "test_credit", amount, reference });
    } else {
      await debit({ userId, type: "test_debit", amount, reference });
    }
  } catch (error) {
    if (error instanceof InvalidAmountError || error instanceof InsufficientFundsError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // Un error inesperado no se silencia
  }

  return NextResponse.json(await getWalletSummary(userId));
}
