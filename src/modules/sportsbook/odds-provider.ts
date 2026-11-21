// ÚNICO lugar que llama a The Odds API. Nunca se registra la URL: lleva la clave.
const BASE = "https://api.the-odds-api.com/v4";

export class OddsConfigError extends Error {}
export class OddsProviderError extends Error {}

export type ProviderOutcome = { name: string; price: number };
export type ProviderEvent = {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: {
    key: string;
    markets: { key: string; outcomes: ProviderOutcome[] }[];
  }[];
};
export type ProviderSport = { key: string; title: string; group: string; active: boolean };

function apiKey() {
  const key = process.env.ODDS_API_KEY;
  if (!key) throw new OddsConfigError("Falta ODDS_API_KEY en las variables de entorno");
  return key;
}

async function call(path: string, params: Record<string, string>) {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("apiKey", apiKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
  } catch {
    throw new OddsProviderError("No se pudo contactar al proveedor de cuotas (tiempo agotado o sin red)");
  }
  if (!res.ok) {
    throw new OddsProviderError(`El proveedor de cuotas respondió ${res.status}`);
  }
  return res;
}

export async function fetchSports(): Promise<ProviderSport[]> {
  const res = await call("/sports", {});
  return res.json();
}

export async function fetchH2hOdds(sportKey: string) {
  const res = await call(`/sports/${encodeURIComponent(sportKey)}/odds`, {
    regions: process.env.ODDS_REGIONS ?? "eu",
    markets: "h2h",
    oddsFormat: "decimal",
    dateFormat: "iso",
  });
  const events = (await res.json()) as ProviderEvent[];
  return {
    events,
    creditsRemaining: res.headers.get("x-requests-remaining"),
    creditsLastCall: res.headers.get("x-requests-last"),
  };
}

export type ProviderScore = {
  id: string;
  completed: boolean;
  home_team: string;
  away_team: string;
  scores: { name: string; score: string }[] | null;
};

// Marcadores recientes de una liga. Consume créditos: revisa el contador.
export async function fetchScores(sportKey: string): Promise<ProviderScore[]> {
  const res = await call(`/sports/${encodeURIComponent(sportKey)}/scores`, {
    daysFrom: "3",
    dateFormat: "iso",
  });
  return res.json();
}
