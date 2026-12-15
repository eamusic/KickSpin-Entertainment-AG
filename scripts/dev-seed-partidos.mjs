// Partidos de prueba para revisar el diseño en local, sin gastar créditos de The Odds API.
// Solo funciona contra una base de datos local. Uso:
//   node --env-file=.env scripts/dev-seed-partidos.mjs          (crea o renueva)
//   node --env-file=.env scripts/dev-seed-partidos.mjs --borrar (los elimina)
import pg from "pg";

const url = process.env.DATABASE_URL ?? "";
const host = (() => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
})();
if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error("Este script solo se ejecuta contra una base de datos local.");
  process.exit(1);
}

const PREFIX = "dev-seed-";
const MIN = 60_000;

// [sport_key, liga, local, visitante, minutos hasta el inicio, cuotas 1/X/2 (X opcional)]
const FIXTURES = [
  ["soccer_spain_la_liga", "La Liga", "Real Betis", "Sevilla", 25, [2.3, 3.3, 3.1]],
  ["soccer_spain_la_liga", "La Liga", "Valencia", "Villarreal", 180, [2.9, 3.4, 2.4]],
  ["soccer_spain_la_liga", "La Liga", "Athletic Club", "Real Sociedad", 1500, [2.1, 3.2, 3.6]],
  ["soccer_epl", "Premier League", "Arsenal", "Chelsea", 70, [1.95, 3.6, 3.9]],
  ["soccer_epl", "Premier League", "Liverpool", "Aston Villa", 1560, [1.55, 4.3, 5.6]],
  ["soccer_epl", "Premier League", "Newcastle", "Brighton", 2900, [2.05, 3.5, 3.4]],
  ["soccer_italy_serie_a", "Serie A", "Inter", "Napoli", 1620, [2.0, 3.4, 3.8]],
  ["soccer_uefa_champs_league", "UEFA Champions League", "Bayern Munich", "PSG", 3000, [1.9, 3.9, 3.7]],
  ["basketball_nba", "NBA", "Boston Celtics", "Miami Heat", 300, [1.45, null, 2.75]],
  ["basketball_nba", "NBA", "Denver Nuggets", "Phoenix Suns", 420, [1.7, null, 2.15]],
  ["basketball_euroleague", "Euroleague", "Real Madrid", "Olympiacos", 1450, [1.6, null, 2.35]],
  ["tennis_atp_aus_open_singles", "ATP Australian Open", "C. Alcaraz", "J. Sinner", 2000, [1.85, null, 1.95]],
  ["icehockey_nhl", "NHL", "Toronto Maple Leafs", "Montréal Canadiens", 600, [1.65, null, 2.25]],
  ["americanfootball_nfl", "NFL", "Kansas City Chiefs", "Buffalo Bills", 2700, [1.8, null, 2.05]],
];

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("begin");
  const del = await client.query("delete from sports_event where external_id like $1", [`${PREFIX}%`]);
  if (process.argv.includes("--borrar")) {
    await client.query("commit");
    console.log(`Eliminados ${del.rowCount} partidos de prueba.`);
  } else {
    const now = Date.now();
    for (const [i, [sportKey, league, home, away, mins, [h, d, a]]] of FIXTURES.entries()) {
      const { rows } = await client.query(
        `insert into sports_event (external_id, sport_key, league_title, home_team, away_team, commence_time, odds_updated_at)
         values ($1, $2, $3, $4, $5, $6, now()) returning id`,
        [`${PREFIX}${i}`, sportKey, league, home, away, new Date(now + mins * MIN)],
      );
      const outcomes = [[home, h], ["Draw", d], [away, a]].filter(([, o]) => o);
      for (const [outcome, odds] of outcomes) {
        await client.query(
          "insert into sports_odds (event_id, market, outcome, odds_milli) values ($1, 'h2h', $2, $3)",
          [rows[0].id, outcome, Math.round(odds * 1000)],
        );
      }
    }
    await client.query("commit");
    console.log(`Creados ${FIXTURES.length} partidos de prueba (antes había ${del.rowCount}).`);
  }
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  await client.end();
}
