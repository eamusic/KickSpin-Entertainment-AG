import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import { ResponsibleGamingError } from "@/modules/responsible/responsible.service";
import { InsufficientFundsError, InvalidAmountError, getWalletSummary } from "@/modules/wallet/wallet.service";
import { mockCasinoEnabled } from "@/modules/casino/mock-provider";
import { GameInputError, runGame } from "@/modules/casino/games";

export async function POST(req: Request) {
  if (!mockCasinoEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  try {
    const round = await runGame({
      userId: session.user.id,
      game: String(body?.game ?? ""),
      amount: Number(body?.amount),
      params: body?.params,
    });
    const wallet = await getWalletSummary(session.user.id, 5);
    return NextResponse.json({ round, balance: wallet.balance });
  } catch (error) {
    if (
      error instanceof GameInputError ||
      error instanceof InvalidAmountError ||
      error instanceof InsufficientFundsError ||
      error instanceof ResponsibleGamingError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
