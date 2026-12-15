import Link from "next/link";
import { getSession } from "@/modules/accounts/session";
import { listUpcomingWithOdds } from "@/modules/sportsbook/sportsbook.service";
import { SportsBoard } from "@/components/SportsBoard";
import { SportIcon } from "@/components/SportIcon";
import { SPORT_LABEL, isSportGroup, sportGroupOf, type SportGroup } from "@/lib/sports";

type League = { key: string; title: string; sport: SportGroup; count: number };

// Las cuotas solo se aceptan si se actualizaron hace menos de ODDS_MAX_AGE_HOURS
function isFresh(last: Date | null, maxAgeMs: number) {
  return !!last && Date.now() - last.getTime() <= maxAgeMs;
}

function href(params: { deporte?: string; liga?: string }) {
  const q = new URLSearchParams();
  if (params.deporte) q.set("deporte", params.deporte);
  if (params.liga) q.set("liga", params.liga);
  const s = q.toString();
  return s ? `/?${s}` : "/";
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ liga?: string; deporte?: string }>;
}) {
  const { liga, deporte: rawDeporte } = await searchParams;
  const deporte = isSportGroup(rawDeporte) ? rawDeporte : undefined;
  const [session, all] = await Promise.all([getSession(), listUpcomingWithOdds(120)]);

  // Ligas y deportes con partidos, ordenados por número de partidos
  const leagueMap = new Map<string, League>();
  for (const e of all) {
    const cur = leagueMap.get(e.sportKey);
    leagueMap.set(e.sportKey, {
      key: e.sportKey,
      title: e.leagueTitle,
      sport: sportGroupOf(e.sportKey),
      count: (cur?.count ?? 0) + 1,
    });
  }
  const leagues = [...leagueMap.values()].sort((a, b) => b.count - a.count);
  const sportMap = new Map<SportGroup, number>();
  for (const l of leagues) sportMap.set(l.sport, (sportMap.get(l.sport) ?? 0) + l.count);
  const sports = [...sportMap.entries()].sort((a, b) => b[1] - a[1]);

  const events = all.filter(
    (e) => (!liga || e.sportKey === liga) && (!deporte || sportGroupOf(e.sportKey) === deporte),
  );

  const maxAgeMs = Number(process.env.ODDS_MAX_AGE_HOURS ?? "12") * 3_600_000;
  const last = all.reduce<Date | null>(
    (acc, e) => (e.oddsUpdatedAt && (!acc || e.oddsUpdatedAt > acc) ? e.oddsUpdatedAt : acc),
    null,
  );
  const fresh = isFresh(last, maxAgeMs);

  const board = events.map((e) => ({
    id: e.id,
    leagueKey: e.sportKey,
    leagueTitle: e.leagueTitle,
    sport: sportGroupOf(e.sportKey),
    homeTeam: e.homeTeam,
    awayTeam: e.awayTeam,
    commenceTime: e.commenceTime.toISOString(),
    outcomes: e.outcomes,
  }));

  const activeLeague = liga ? leagueMap.get(liga) : undefined;
  const heading = activeLeague?.title ?? (deporte ? SPORT_LABEL[deporte] : "Próximos partidos");

  return (
    <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4">
      {!session && (
        <section className="relative mb-4 overflow-hidden rounded-2xl border bg-pizarra px-5 py-5 sm:px-8 sm:py-6">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-esmeralda/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-ambar/10 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-1 text-[11px] font-bold tracking-[0.3em] text-esmeralda">KICKSPIN ENTERTAINMENT</p>
              <h1 className="text-2xl font-extrabold sm:text-3xl">
                Play Smart, <span className="text-ambar">Bet Fast.</span>
              </h1>
              <p className="mt-1 max-w-lg text-sm text-slate-300">
                Cuotas claras, combinadas de hasta 10 selecciones y casino propio con RTP publicado.
              </p>
            </div>
            <div className="flex gap-2">
              <Link href="/registro" className="rounded-lg bg-esmeralda px-5 py-2.5 text-sm font-bold text-noche hover:bg-emerald-400">
                Crear cuenta
              </Link>
              <Link href="/login" className="rounded-lg border border-slate-600 px-5 py-2.5 text-sm hover:border-esmeralda">
                Entrar
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Menú lateral: deportes y ligas */}
        <aside className="hidden lg:block">
          <nav className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col gap-4 overflow-y-auto rounded-2xl border bg-pizarra p-3 text-sm">
            {leagues.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-bold tracking-widest text-esmeralda">POPULARES</p>
              <ul className="flex flex-col">
                {leagues.slice(0, 6).map((l) => (
                  <li key={l.key}>
                    <Link
                      href={href({ liga: l.key })}
                      className={
                        "flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-noche " +
                        (liga === l.key ? "bg-noche text-esmeralda" : "text-slate-200")
                      }
                    >
                      <SportIcon sport={l.sport} className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate">{l.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            )}

            <div>
              <p className="mb-1.5 px-2 text-[11px] font-bold tracking-widest text-esmeralda">DEPORTES</p>
              <ul className="flex flex-col">
                <li>
                  <Link
                    href="/"
                    className={
                      "flex items-center justify-between rounded-lg px-2 py-2 hover:bg-noche " +
                      (!liga && !deporte ? "bg-noche text-esmeralda" : "text-slate-200")
                    }
                  >
                    <span>Todos</span>
                    <span className="font-mono text-xs text-slate-500">{all.length}</span>
                  </Link>
                </li>
                {sports.map(([sport, count]) => (
                  <li key={sport}>
                    <Link
                      href={href({ deporte: sport })}
                      className={
                        "flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-noche " +
                        (deporte === sport && !liga ? "bg-noche text-esmeralda" : "text-slate-200")
                      }
                    >
                      <SportIcon sport={sport} className="h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate">{SPORT_LABEL[sport]}</span>
                      <span className="font-mono text-xs text-slate-500">{count}</span>
                    </Link>
                    {(deporte === sport || activeLeague?.sport === sport) && (
                      <ul className="mb-1 ml-6 border-l border-slate-800 pl-2">
                        {leagues
                          .filter((l) => l.sport === sport)
                          .map((l) => (
                            <li key={l.key}>
                              <Link
                                href={href({ deporte: sport, liga: l.key })}
                                className={
                                  "flex justify-between gap-2 rounded px-2 py-1.5 text-[13px] hover:bg-noche " +
                                  (liga === l.key ? "text-esmeralda" : "text-slate-400")
                                }
                              >
                                <span className="truncate">{l.title}</span>
                                <span className="font-mono text-xs">{l.count}</span>
                              </Link>
                            </li>
                          ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-auto border-t border-slate-800 pt-3">
              <Link href="/casino" className="flex items-center justify-between rounded-lg bg-noche px-3 py-2.5 hover:text-ambar">
                <span className="font-display font-bold">Casino KickSpin</span>
                <span aria-hidden>→</span>
              </Link>
            </div>
          </nav>
        </aside>

        <div className="min-w-0">
          {/* Fila de deportes (todas las pantallas) */}
          {sports.length > 0 && (
            <nav className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              <SportChip href="/" active={!liga && !deporte} label="Todos" />
              {sports.map(([sport]) => (
                <SportChip
                  key={sport}
                  href={href({ deporte: sport })}
                  active={deporte === sport || activeLeague?.sport === sport}
                  label={SPORT_LABEL[sport]}
                  sport={sport}
                />
              ))}
              <SportChip href="/casino" label="Casino" casino />
            </nav>
          )}

          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl font-extrabold">{heading}</h2>
            {all.length > 0 && (
              <p className={"text-xs " + (fresh ? "text-slate-500" : "font-semibold text-ambar")}>
                {fresh
                  ? `Cuotas actualizadas ${last!.toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} (Madrid)`
                  : "Cuotas desactualizadas: las apuestas se reanudan al actualizarlas."}
              </p>
            )}
          </div>

          {board.length === 0 ? (
            <div className="rounded-2xl border bg-pizarra p-8 text-center text-sm text-slate-400">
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

function SportChip({
  href,
  label,
  active = false,
  sport,
  casino = false,
}: {
  href: string;
  label: string;
  active?: boolean;
  sport?: SportGroup;
  casino?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        "flex min-w-[84px] shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors " +
        (active
          ? "border-esmeralda bg-esmeralda/10 text-esmeralda"
          : casino
            ? "border-ambar/40 bg-pizarra text-ambar hover:border-ambar"
            : "bg-pizarra text-slate-300 hover:border-slate-600 hover:text-white")
      }
    >
      {sport ? (
        <SportIcon sport={sport} className="h-6 w-6" />
      ) : casino ? (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M8 9v6M12 9v6M16 9v6" />
        </svg>
      ) : (
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" />
          <rect x="13" y="13" width="7" height="7" rx="1.5" />
        </svg>
      )}
      <span className="whitespace-nowrap">{label}</span>
    </Link>
  );
}
