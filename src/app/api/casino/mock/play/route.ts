import { ResponsibleGamingError } from "@/modules/responsible/responsible.service";
import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import {
  InsufficientFundsError,
  InvalidAmountError,
  getWalletSummary,
} from "@/modules/wallet/wallet.service";
import {
  mockCasinoEnabled,
  runMockRound,
  type MockScenario,
} from "@/modules/casino/mock-provider";

const SCENARIOS: MockScenario[] = ["normal", "duplicate_bet", "duplicate_win", "rollback"];

export async function POST(req: Request) {
  if (!mockCasinoEnabled()) {
    return NextResponse.json({ error: "No disponible" }, { status: 404 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const amount = Number(body?.amount);
  const scenario = (body?.scenario ?? "normal") as MockScenario;
  if (!SCENARIOS.includes(scenario)) {
    return NextResponse.json({ error: "Escenario inválido" }, { status: 400 });
  }

  try {
    const round = await runMockRound({ userId: session.user.id, amount, scenario });
    const wallet = await getWalletSummary(session.user.id, 5);
    return NextResponse.json({ round, balance: wallet.balance });
  } catch (error) {
    if (error instanceof InvalidAmountError || error instanceof InsufficientFundsError || error instanceof ResponsibleGamingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // Un error inesperado no se silencia
  }
}
