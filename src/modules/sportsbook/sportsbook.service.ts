import { applyMargin, median, toMilli } from "./odds-math";
import { fetchH2hOdds, type ProviderEvent } from "./odds-provider";
import {
  getLastOddsUpdate,
  listByIds,
  listUpcoming,
  runInTransaction,
  upsertEvent,
  upsertOdds,
} from "./sportsbook.repository";

const MARKET = "h2h";

// Mediana de las casas de apuestas para cada resultado (local, empate, visitante)
function consensus(ev: ProviderEvent) {
  const byOutcome = new Map<string, number[]>();
  for (const bm of ev.bookmakers) {
    const market = bm.markets.find((m) => m.key === MARKET);
    if (!market) continue;
    for (const o of market.outcomes) {
      if (!(o.price > 1)) continue;
      byOutcome.set(o.name, [...(byOutcome.get(o.name) ?? []), o.price]);
    }
  }
  return [...byOutcome.entries()].map(([name, prices]) => ({
    name,
    price: median(prices),
  }));
}

export async function refreshOdds(sportKey: string, opts: { force?: boolean } = {}) {
  const ttlMinutes = Number(process.env.ODDS_REFRESH_MINUTES ?? "360");

  if (!opts.force) {
    const last = await getLastOddsUpdate(sportKey);
    if (last && Date.now() - last.getTime() < ttlMinutes * 60_000) {
      return { skipped: true as const, reason: "Caché vigente", lastUpdate: last };
    }
  }

  const { events, creditsRemaining, creditsLastCall } = await fetchH2hOdds(sportKey);

  let saved = 0;
  await runInTransaction(async (tx) => {
    for (const ev of events) {
      const outcomes = consensus(ev);
      if (outcomes.length < 2) continue;
      const row = await upsertEvent(tx, {
        externalId: ev.id,
        sportKey: ev.sport_key,
        leagueTitle: ev.sport_title,
        homeTeam: ev.home_team,
        awayTeam: ev.away_team,
        commenceTime: new Date(ev.commence_time),
      });
      await upsertOdds(
        tx,
        outcomes.map((o) => ({
          eventId: row.id,
          market: MARKET,
          outcome: o.name,
          oddsMilli: toMilli(o.price),
        })),
      );
      saved++;
    }
  });

  return { skipped: false as const, eventsSaved: saved, creditsRemaining, creditsLastCall };
}

// Cuotas que ofrece la casa: sin el margen del proveedor y con el margen propio, redondeadas a favor de la casa
function offered(rows: { outcome: string; oddsMilli: number }[]) {
  const margin = Number(process.env.ODDS_MARGIN_PERCENT ?? "5");
  const adjusted = applyMargin(rows.map((r) => r.oddsMilli / 1000), margin);
  return rows.map((r, i) => ({
    outcome: r.outcome,
    odds: Math.max(1.01, Math.floor(adjusted[i] * 100) / 100),
  }));
}

export async function listUpcomingWithOdds(limit = 30) {
  const { events, odds } = await listUpcoming(limit);
  return events.map((e) => {
    const rows = odds.filter((o) => o.eventId === e.id && o.market === MARKET);
    const order = (name: string) =>
      name === e.homeTeam ? 0 : name === "Draw" ? 1 : 2;
    const outcomes = offered(rows).sort((a, b) => order(a.outcome) - order(b.outcome));
    return { ...e, outcomes };
  });
}

// Cuotas que la casa ofrece ahora mismo, en milésimas, para fijarlas en un boleto
export async function getOfferedForEvents(ids: string[]) {
  const { events, odds } = await listByIds(ids);
  return events.map((e) => {
    const rows = odds.filter((o) => o.eventId === e.id && o.market === MARKET);
    return {
      id: e.id,
      status: e.status,
      commenceTime: e.commenceTime,
      oddsUpdatedAt: e.oddsUpdatedAt,
      homeTeam: e.homeTeam,
      awayTeam: e.awayTeam,
      outcomes: offered(rows).map((o) => ({
        outcome: o.outcome,
        oddsMilli: Math.round(o.odds * 1000),
      })),
    };
  });
}
