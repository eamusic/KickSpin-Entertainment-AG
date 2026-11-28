import { ResponsibleGamingError } from "@/modules/responsible/responsible.service";
import { NextResponse } from "next/server";
import { getSession } from "@/modules/accounts/session";
import { BetValidationError, getMyTickets, placeTicket } from "@/modules/bets/bets.service";
import { InsufficientFundsError } from "@/modules/wallet/wallet.service";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 });

  try {
    const result = await placeTicket({
      userId: session.user.id,
      requestId: String(body.requestId ?? ""),
      stake: Number(body.stake),
      selections: Array.isArray(body.selections) ? body.selections : [],
    });
    return NextResponse.json({
      ticketId: result.ticket.id,
      type: result.ticket.type,
      totalOddsMilli: result.ticket.totalOddsMilli,
      potentialPayout: result.ticket.potentialPayout,
      duplicated: result.duplicated,
    });
  } catch (error) {
    if (error instanceof BetValidationError || error instanceof InsufficientFundsError || error instanceof ResponsibleGamingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // Un error inesperado no se silencia
  }
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  return NextResponse.json(await getMyTickets(session.user.id));
}
