import { credit } from "../wallet/wallet.service";
import { recordAdminAction } from "../audit/audit.service";
import { fetchScores } from "../sportsbook/odds-provider";
import { runInTransaction, type Tx } from "./bets.repository";
import {
  closeTicket,
  finishEvent,
  legsOfTicket,
  listPendingEvents,
  lockEvent,
  lockTicket,
  openLegsOfEvent,
  setLegStatus,
} from "./settlement.repository";

export class SettlementError extends Error {}

export type Resolution = { kind: "result"; outcome: string } | { kind: "void" };

export const getPendingEvents = listPendingEvents;

// Decide qué pasa con un boleto según el estado de todas sus selecciones
async function evaluateTicket(tx: Tx, ticketId: string) {
  const t = await lockTicket(tx, ticketId);
  if (!t || t.status !== "open") return;
  const legs = await legsOfTicket(tx, ticketId);

  // Basta una selección perdida para perder el boleto
  if (legs.some((l) => l.status === "lost")) {
    await closeTicket(tx, t.id, "lost", 0);
    return;
  }
  // Si aún quedan abiertas (y ninguna perdió), se espera
  if (legs.some((l) => l.status === "open")) return;

  const won = legs.filter((l) => l.status === "won");

  // Todas anuladas: se devuelve la apuesta
  if (won.length === 0) {
    await credit({
      userId: t.userId,
      type: "bet_refund",
      amount: t.stake,
      reference: `bet:${t.id}:refund`,
      meta: { ticketId: t.id },
      tx,
    });
    await closeTicket(tx, t.id, "void", t.stake);
    return;
  }

  // Sin anuladas, el pago es el fijado al apostar. Con anuladas, esa cuota cuenta como 1,00.
  let payout = t.potentialPayout;
  if (won.length !== legs.length) {
    let total = 1000;
    for (const l of [...won].sort((a, b) => a.id.localeCompare(b.id))) {
      total = Math.floor((total * l.oddsMilli) / 1000);
    }
    payout = Math.floor((t.stake * total) / 1000);
  }
  await credit({
    userId: t.userId,
    type: "bet_win",
    amount: payout,
    reference: `bet:${t.id}:payout`,
    meta: { ticketId: t.id },
    tx,
  });
  await closeTicket(tx, t.id, "won", payout);
}

// Liquida un partido completo: selecciones, boletos y pagos, todo en una transacción
export async function settleEvent(eventId: string, resolution: Resolution, actor: string) {
  return runInTransaction(async (tx) => {
    const ev = await lockEvent(tx, eventId);
    if (!ev) throw new SettlementError("Partido inexistente");
    if (ev.status === "finished" || ev.status === "cancelled") {
      return { alreadySettled: true as const, legs: 0, tickets: 0 };
    }
    if (resolution.kind === "result") {
      const valid = [ev.homeTeam, ev.awayTeam, "Draw"];
      if (!valid.includes(resolution.outcome)) {
        throw new SettlementError("Resultado inválido para ese partido");
      }
    }

    await finishEvent(
      tx,
      ev.id,
      resolution.kind === "void" ? "cancelled" : "finished",
      resolution.kind === "result" ? resolution.outcome : null,
    );

    const legs = await openLegsOfEvent(tx, ev.id);
    for (const leg of legs) {
      const status =
        resolution.kind === "void" ? "void" : leg.outcome === resolution.outcome ? "won" : "lost";
      await setLegStatus(tx, leg.id, status);
    }

    // Orden fijo para evitar bloqueos cruzados entre liquidaciones simultáneas
    const ticketIds = [...new Set(legs.map((l) => l.ticketId))].sort();
    for (const id of ticketIds) await evaluateTicket(tx, id);

    await recordAdminAction(tx, {
      actor,
      action: resolution.kind === "void" ? "event_void" : "event_settle",
      targetId: ev.id,
      details: {
        match: `${ev.homeTeam} vs ${ev.awayTeam}`,
        resolution,
        legs: legs.length,
        tickets: ticketIds.length,
      },
    });
    return { alreadySettled: false as const, legs: legs.length, tickets: ticketIds.length };
  });
}

// Consulta los marcadores y liquida los partidos terminados
export async function runAutoSettlement(actor: string, sportKey?: string) {
  const pending = await listPendingEvents();
  const keys = sportKey ? [sportKey] : [...new Set(pending.map((e) => e.sportKey))];
  const settled: Record<string, unknown>[] = [];
  let checked = 0;

  for (const key of keys) {
    const scores = await fetchScores(key);
    checked += scores.length;
    const byExternal = new Map(
      pending.filter((e) => e.sportKey === key).map((e) => [e.externalId, e]),
    );

    for (const s of scores) {
      const ev = byExternal.get(s.id);
      if (!ev || !s.completed || !s.scores) continue;
      const home = Number(s.scores.find((x) => x.name === s.home_team)?.score);
      const away = Number(s.scores.find((x) => x.name === s.away_team)?.score);
      if (!Number.isInteger(home) || !Number.isInteger(away)) continue;

      const outcome = home > away ? ev.homeTeam : away > home ? ev.awayTeam : "Draw";
      const r = await settleEvent(ev.id, { kind: "result", outcome }, actor);
      settled.push({
        match: `${ev.homeTeam} vs ${ev.awayTeam}`,
        score: `${home}-${away}`,
        outcome,
        ...r,
      });
    }
  }
  return { sportsChecked: keys.length, scoresReceived: checked, settled };
}
