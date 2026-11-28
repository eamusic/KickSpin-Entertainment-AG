import { assertCanWager } from "../responsible/responsible.service";
import { debit } from "../wallet/wallet.service";
import { getOfferedForEvents } from "../sportsbook/sportsbook.service";
import {
  findTicketByRequest,
  insertLegs,
  insertTicket,
  listTicketsByUser,
  runInTransaction,
} from "./bets.repository";

export class BetValidationError extends Error {}

// Límites iniciales (centavos). Más adelante serán configurables y por usuario.
const MIN_STAKE = 100; // €1 (centavos)
const MAX_STAKE = 200_000; // €2.000
const MAX_LEGS = 10;
const MAX_TOTAL_ODDS_MILLI = 1_000_000; // cuota total máxima: 1000,00
const MAX_PAYOUT = 1_000_000_000; // coincide con el tope de movimiento de la billetera
const MAX_ODDS_AGE_MS = Number(process.env.ODDS_MAX_AGE_HOURS ?? "12") * 3_600_000;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type Selection = { eventId: string; outcome: string };

export async function placeTicket(input: {
  userId: string;
  requestId: string;
  stake: number;
  selections: Selection[];
}) {
  const { userId, requestId, stake, selections } = input;

  if (!/^[A-Za-z0-9_-]{8,80}$/.test(requestId)) {
    throw new BetValidationError("Identificador de envío inválido");
  }
  if (!Number.isSafeInteger(stake) || stake < MIN_STAKE || stake > MAX_STAKE) {
    throw new BetValidationError("La apuesta debe estar entre €1 y €2.000");
  }
  if (!Array.isArray(selections) || selections.length < 1 || selections.length > MAX_LEGS) {
    throw new BetValidationError(`Elige entre 1 y ${MAX_LEGS} selecciones`);
  }
  for (const s of selections) {
    if (typeof s?.eventId !== "string" || !UUID.test(s.eventId) || typeof s?.outcome !== "string") {
      throw new BetValidationError("Selección inválida");
    }
  }
  const ids = selections.map((s) => s.eventId);
  if (new Set(ids).size !== ids.length) {
    throw new BetValidationError(
      "Dos selecciones del mismo partido no pueden ir en el mismo boleto",
    );
  }

  const events = await getOfferedForEvents(ids);
  const byId = new Map(events.map((e) => [e.id, e]));
  const now = Date.now();

  // La cuota la decide el servidor; lo que mande el navegador no cuenta
  const legs = selections.map((sel) => {
    const ev = byId.get(sel.eventId);
    if (!ev) throw new BetValidationError("Partido inexistente");
    if (ev.status !== "upcoming" || ev.commenceTime.getTime() <= now) {
      throw new BetValidationError(`${ev.homeTeam} vs ${ev.awayTeam}: ya no admite apuestas`);
    }
    if (!ev.oddsUpdatedAt || now - ev.oddsUpdatedAt.getTime() > MAX_ODDS_AGE_MS) {
      throw new BetValidationError("Las cuotas están desactualizadas, intenta más tarde");
    }
    const o = ev.outcomes.find((x) => x.outcome === sel.outcome);
    if (!o) throw new BetValidationError("Resultado inexistente para ese partido");
    return { eventId: ev.id, market: "h2h", outcome: o.outcome, oddsMilli: o.oddsMilli };
  });

  let totalOddsMilli = 1000;
  for (const l of legs) totalOddsMilli = Math.floor((totalOddsMilli * l.oddsMilli) / 1000);
  if (totalOddsMilli > MAX_TOTAL_ODDS_MILLI) {
    throw new BetValidationError("La cuota total supera el máximo permitido");
  }
  const potentialPayout = Math.floor((stake * totalOddsMilli) / 1000);
  if (potentialPayout > MAX_PAYOUT) {
    throw new BetValidationError("El pago posible supera el máximo permitido");
  }
  const type = legs.length === 1 ? "single" : "combo";

  // Boleto, selecciones y descuento de saldo: todo junto o nada
  return runInTransaction(async (tx) => {
    const ticket = await insertTicket(tx, {
      userId,
      requestId,
      type,
      stake,
      totalOddsMilli,
      potentialPayout,
    });
    if (!ticket) {
      const existing = await findTicketByRequest(tx, userId, requestId);
      return { ticket: existing!, duplicated: true };
    }
    await insertLegs(tx, legs.map((l) => ({ ...l, ticketId: ticket.id })));
    await assertCanWager(tx, userId, stake);
    await debit({
      userId,
      type: "bet_stake",
      amount: stake,
      reference: `bet:${ticket.id}:stake`,
      meta: { ticketId: ticket.id, type },
      tx,
    });
    return { ticket, duplicated: false };
  });
}

export function getMyTickets(userId: string, limit = 20) {
  return listTicketsByUser(userId, limit);
}
