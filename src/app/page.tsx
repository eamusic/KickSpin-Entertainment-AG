import Link from "next/link";
import { getSession } from "@/modules/accounts/session";
import { listUpcomingWithOdds } from "@/modules/sportsbook/sportsbook.service";
import { SportsBoard } from "@/components/SportsBoard";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ liga?: string }>;
}) {
  const { liga } = await searchParams;
  const [session, all] = await Promise.all([getSession(), listUpcomingWithOdds(80)]);

  const leagueMap = new Map<string, { title: string; count: number }>();
  for (const e of all) {
    const cur = leagueMap.get(e.sportKey);
    leagueMap.set(e.sportKey, { title: e.leagueTitle, count: (cur?.count ?? 0) + 1 });
  }
  const leagues = [...leagueMap.entries()].map(([key, v]) => ({ key, ...v }));
  const events = liga ? all.filter((e) => e.sportKey === liga) : all;

  const maxAgeMs = Number(process.env.ODDS_MAX_AGE_HOURS ?? "12") * 3_600_000;
  const last = all.reduce<Date | null>(
    (acc, e) => (e.oddsUpdatedAt && (!acc || e.oddsUpdatedAt > acc) ? e.oddsUpdatedAt : acc),
    null,
  );
  const fresh = !!last && Date.now() - last.getTime() <= maxAgeMs;

  const board = events.map((e) => ({
    id: e.id,
    leagueTitle: e.leagueTitle,
    homeTeam: e.homeTeam,
    awayTeam: e.awayTeam,
    commenceTime: e.commenceTime.toISOString(),
    outcomes: e.outcomes,
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      {!session && (
        <section className="mb-6 overflow-hidden rounded-2xl border bg-gradient-to-r from-pizarra via-pizarra to-noche p-6 sm:p-8">
          <p className="mb-1 text-xs font-bold tracking-[0.3em] text-esmeralda">KICKSPIN ENTERTAINMENT</p>
          <h1 className="mb-2 text-3xl font-extrabold sm:text-4xl">
            Play Smart, <span className="text-ambar">Bet Fast.</span>
          </h1>
          <p className="mb-4 max-w-xl text-slate-300">
            Cuotas claras, combinadas de hasta 10 selecciones y casino en un solo lugar.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/registro" className="rounded-lg bg-esmeralda px-5 py-2.5 font-semibold text-noche">
              Crear cuenta
            </Link>
            <Link href="/casino" className="rounded-lg border px-5 py-2.5 hover:border-esmeralda">
              Ver el casino
            </Link>
          </div>
        </section>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-pizarra p-3 text-sm">
          <p className="font-display font-bold text-esmeralda">Combinadas</p>
          <p className="text-slate-400">Suma hasta 10 selecciones en un solo boleto.</p>
        </div>
        <Link href="/casino" className="rounded-xl border bg-pizarra p-3 text-sm hover:border-esmeralda">
          <p className="font-display font-bold text-esmeralda">Casino</p>
          <p className="text-slate-400">Tragamonedas, ruleta y más juegos de mesa.</p>
        </Link>
        <Link href="/juego-responsable" className="rounded-xl border bg-pizarra p-3 text-sm hover:border-esmeralda">
          <p className="font-display font-bold text-esmeralda">Juego responsable</p>
          <p className="text-slate-400">Fija tus límites o autoexcluye tu cuenta.</p>
        </Link>
      </div>

      {leagues.length > 0 && (
        <nav className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          <Link href="/" className={"shrink-0 rounded-full border px-3 py-1 text-sm " + (!liga ? "border-esmeralda text-esmeralda" : "")}>
            Todas
          </Link>
          {leagues.map((l) => (
            <Link
              key={l.key}
              href={`/?liga=${l.key}`}
              className={"shrink-0 rounded-full border px-3 py-1 text-sm " + (liga === l.key ? "border-esmeralda text-esmeralda" : "")}
            >
              {l.title}
            </Link>
          ))}
        </nav>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[210px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-xl border bg-pizarra p-3 text-sm">
            <p className="mb-2 text-xs font-bold tracking-widest text-slate-400">LIGAS</p>
            <ul className="flex flex-col gap-1">
              <li>
                <Link href="/" className={"flex justify-between rounded px-2 py-1.5 hover:bg-noche " + (!liga ? "text-esmeralda" : "")}>
                  <span>Todas</span>
                  <span className="text-slate-400">{all.length}</span>
                </Link>
              </li>
              {leagues.map((l) => (
                <li key={l.key}>
                  <Link
                    href={`/?liga=${l.key}`}
                    className={"flex justify-between rounded px-2 py-1.5 hover:bg-noche " + (liga === l.key ? "text-esmeralda" : "")}
                  >
                    <span className="truncate">{l.title}</span>
                    <span className="text-slate-400">{l.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div>
          {all.length > 0 && (
            <p className={"mb-3 text-xs " + (fresh ? "text-slate-400" : "text-ambar")}>
              {fresh
                ? `Cuotas actualizadas: ${last!.toLocaleString("es-ES", { timeZone: "Europe/Madrid" })} (hora de Madrid)`
                : "Las cuotas están desactualizadas: las apuestas se reanudan cuando se actualicen."}
            </p>
          )}

          {board.length === 0 ? (
            <div className="rounded-xl border bg-pizarra p-6 text-sm text-slate-400">
              {session?.user.role === "admin" ? (
                <>
                  Aún no hay partidos. <Link href="/admin/cuotas" className="underline">Actualiza las cuotas</Link>.
                </>
              ) : (
                "Pronto habrá partidos disponibles."
              )}
            </div>
          ) : (
            <SportsBoard events={board} loggedIn={!!session} bettingOpen={fresh} />
          )}
        </div>
      </div>
    </main>
  );
}
