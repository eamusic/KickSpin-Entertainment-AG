"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { newRequestId } from "@/lib/request-id";
import type { SportGroup } from "@/lib/sports";
import { SportIcon } from "./SportIcon";
import { TeamKit } from "./TeamKit";

export type BoardEvent = {
  id: string;
  leagueKey: string;
  leagueTitle: string;
  sport: SportGroup;
  homeTeam: string;
  awayTeam: string;
  commenceTime: string;
  outcomes: { outcome: string; odds: number }[];
};

type Pick = { ev: BoardEvent; outcome: string; odds: number };

const QUICK = [5, 10, 25, 50];
const MAX_SELECTIONS = 10;

const outcomeLabel = (ev: BoardEvent, o: string) => (o === "Draw" ? "Empate" : o === ev.homeTeam ? ev.homeTeam : ev.awayTeam);
const shortLabel = (ev: BoardEvent, o: string) => (o === "Draw" ? "X" : o === ev.homeTeam ? "1" : "2");

// Las fechas dependen de la zona del jugador: se calculan solo en el navegador
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return now;
}

function dayKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string, now: number) {
  const d = new Date(iso);
  const today = new Date(now);
  const tomorrow = new Date(now + 86_400_000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Hoy";
  if (same(d, tomorrow)) return "Mañana";
  const s = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

function StartsIn({ iso, now }: { iso: string; now: number | null }) {
  if (now === null) return null;
  const mins = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (mins < 0 || mins > 90) return null;
  return (
    <span className="rounded bg-ambar/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ambar">
      {mins <= 1 ? "Empieza ya" : `En ${mins} min`}
    </span>
  );
}

function OddsButton({
  ev,
  outcome,
  odds,
  active,
  disabled,
  onClick,
  showTeam = false,
}: {
  ev: BoardEvent;
  outcome: string;
  odds: number;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  showTeam?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
      title={`${outcomeLabel(ev, outcome)} · ${odds.toFixed(2)}`}
      onClick={onClick}
      className={
        "flex h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-lg border px-1 transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
        (active
          ? "border-esmeralda bg-esmeralda text-noche"
          : "border-slate-800 bg-noche hover:border-esmeralda/70 hover:bg-slate-900")
      }
    >
      <span className={"max-w-full truncate text-[10px] font-semibold " + (active ? "text-noche/70" : "text-slate-500")}>
        {showTeam ? outcomeLabel(ev, outcome) : shortLabel(ev, outcome)}
      </span>
      <span className={"font-mono text-sm font-bold tabular-nums " + (active ? "text-noche" : "text-ambar")}>
        {odds.toFixed(2)}
      </span>
    </button>
  );
}

export function SportsBoard({
  events,
  loggedIn,
  bettingOpen,
}: {
  events: BoardEvent[];
  loggedIn: boolean;
  bettingOpen: boolean;
}) {
  const router = useRouter();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [stake, setStake] = useState("10");
  const [requestId, setRequestId] = useState(() => newRequestId());
  const [mensaje, setMensaje] = useState<{ ok: boolean; text: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      q
        ? events.filter((e) =>
            [e.homeTeam, e.awayTeam, e.leagueTitle].some((s) => s.toLowerCase().includes(q)),
          )
        : events,
    [events, q],
  );

  // Destacados: los próximos partidos con mercado completo
  const featured = useMemo(
    () => (q ? [] : events.filter((e) => e.outcomes.length >= 2).slice(0, 4)),
    [events, q],
  );

  // Agrupación por día (en el navegador) y por liga
  const days = useMemo(() => {
    const out: { key: string; iso: string; leagues: { key: string; title: string; sport: SportGroup; list: BoardEvent[] }[] }[] = [];
    for (const e of visible) {
      const k = now === null ? "all" : dayKey(e.commenceTime);
      let day = out.find((d) => d.key === k);
      if (!day) out.push((day = { key: k, iso: e.commenceTime, leagues: [] }));
      let lg = day.leagues.find((l) => l.key === e.leagueKey);
      if (!lg) day.leagues.push((lg = { key: e.leagueKey, title: e.leagueTitle, sport: e.sport, list: [] }));
      lg.list.push(e);
    }
    return out;
  }, [visible, now]);

  const picks: Pick[] = events
    .filter((e) => selected[e.id])
    .map((e) => ({
      ev: e,
      outcome: selected[e.id],
      odds: e.outcomes.find((o) => o.outcome === selected[e.id])?.odds ?? 1,
    }));

  // Solo informativo: el servidor vuelve a calcular todo
  const totalOdds = picks.reduce((acc, p) => acc * p.odds, 1);
  const stakeCents = Math.round(Number(stake.replace(",", ".")) * 100);
  const stakeOk = Number.isFinite(stakeCents) && stakeCents > 0;
  const posible = stakeOk ? Math.floor(stakeCents * totalOdds) : 0;
  const tooMany = picks.length > MAX_SELECTIONS;

  function toggle(eventId: string, outcome: string) {
    setMensaje(null);
    setSelected((prev) => {
      const next = { ...prev };
      if (next[eventId] === outcome) delete next[eventId];
      else next[eventId] = outcome;
      return next;
    });
  }

  async function apostar() {
    if (!loggedIn) {
      router.push("/login");
      return;
    }
    setMensaje(null);
    setEnviando(true);
    const res = await fetch("/api/bets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId,
        stake: stakeCents,
        selections: picks.map((p) => ({ eventId: p.ev.id, outcome: p.outcome })),
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setEnviando(false);
    if (!res || !res.ok) {
      setMensaje({ ok: false, text: data.error ?? "No se pudo registrar la apuesta" });
      return;
    }
    setSelected({});
    setRequestId(newRequestId());
    setMensaje({ ok: true, text: "Apuesta registrada." });
    router.refresh();
  }

  const slip = (
    <div className="flex flex-col rounded-2xl border bg-pizarra text-sm shadow-2xl shadow-black/40">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <p className="font-display font-bold">
          Boleto
          {picks.length > 0 && (
            <span className="ml-2 rounded-full bg-esmeralda px-2 py-0.5 text-xs text-noche">{picks.length}</span>
          )}
          <span className="ml-2 text-xs font-medium text-slate-400">
            {picks.length === 1 ? "Simple" : picks.length > 1 ? "Combinada" : ""}
          </span>
        </p>
        <div className="flex items-center gap-3">
          {picks.length > 0 && (
            <button type="button" onClick={() => setSelected({})} className="text-xs text-slate-400 hover:text-red-400">
              Vaciar
            </button>
          )}
          <button type="button" onClick={() => setSheetOpen(false)} className="text-slate-400 xl:hidden" aria-label="Cerrar boleto">
            ✕
          </button>
        </div>
      </div>

      {picks.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <p className="font-medium text-slate-300">Tu boleto está vacío</p>
          <p className="mt-1 text-xs text-slate-500">Toca una cuota para añadirla. Combina hasta {MAX_SELECTIONS} partidos.</p>
          {mensaje?.ok && (
            <p className="mt-4 rounded-lg bg-esmeralda/10 px-3 py-2 text-xs text-esmeralda">
              {mensaje.text}{" "}
              <Link href="/panel/apuestas" className="font-semibold underline">
                Ver mis apuestas
              </Link>
            </p>
          )}
        </div>
      ) : (
        <>
          <ul className="max-h-[40vh] overflow-y-auto xl:max-h-[46vh]">
            {picks.map((p) => (
              <li key={p.ev.id} className="flex items-start gap-3 border-b border-slate-800/70 px-4 py-3">
                <button
                  type="button"
                  aria-label="Quitar selección"
                  onClick={() => toggle(p.ev.id, p.outcome)}
                  className="mt-0.5 text-slate-500 hover:text-red-400"
                >
                  ✕
                </button>
                <div className="min-w-0 flex-1">
                  <p className="flex min-w-0 items-center gap-1.5 font-semibold">
                    {p.outcome !== "Draw" && <TeamKit team={p.outcome} sport={p.ev.sport} className="h-4 w-4" />}
                    <span className="truncate">{outcomeLabel(p.ev, p.outcome)}</span>
                  </p>
                  <p className="truncate text-xs text-slate-400">Ganador del partido</p>
                  <p className="truncate text-xs text-slate-500">
                    {p.ev.homeTeam} v {p.ev.awayTeam}
                  </p>
                </div>
                <span className="font-mono font-bold tabular-nums text-ambar">{p.odds.toFixed(2)}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 px-4 py-3">
            {tooMany && (
              <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                Máximo {MAX_SELECTIONS} selecciones por boleto.
              </p>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Cuota total</span>
              <strong className="font-mono text-base tabular-nums text-ambar">{totalOdds.toFixed(2)}</strong>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-700 bg-noche px-3 py-2 focus-within:border-esmeralda">
              <span className="text-slate-400">Importe</span>
              <span className="flex items-center gap-1">
                <input
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  inputMode="decimal"
                  aria-label="Importe de la apuesta en euros"
                  className="w-24 border-0 bg-transparent p-0 text-right font-mono text-base font-bold focus:outline-none"
                />
                <span className="text-slate-400">€</span>
              </span>
            </label>

            <div className="grid grid-cols-4 gap-2">
              {QUICK.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setStake(String(v))}
                  className={
                    "rounded-lg border py-1.5 text-xs font-semibold " +
                    (stake === String(v) ? "border-esmeralda text-esmeralda" : "border-slate-700 hover:border-slate-500")
                  }
                >
                  {v} €
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-lg bg-noche px-3 py-2">
              <span className="text-slate-400">Ganancia posible</span>
              <strong className="font-mono text-base tabular-nums text-esmeralda">{formatMoney(posible)}</strong>
            </div>

            <button
              type="button"
              disabled={enviando || !stakeOk || tooMany || !bettingOpen}
              onClick={apostar}
              className="w-full rounded-xl bg-esmeralda py-3 font-display text-base font-extrabold text-noche transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              {!bettingOpen
                ? "Apuestas en pausa"
                : enviando
                  ? "Enviando…"
                  : loggedIn
                    ? `Apostar ${stakeOk ? formatMoney(stakeCents) : ""}`
                    : "Entra para apostar"}
            </button>

            {mensaje && !mensaje.ok && (
              <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {mensaje.text}
              </p>
            )}
            <p className="text-center text-[11px] text-slate-500">
              La cuota final la fija el servidor al registrar la apuesta.
            </p>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5 pb-24 xl:pb-0">
        <label className="flex items-center gap-3 rounded-full border border-slate-800 bg-pizarra px-4 py-2.5 focus-within:border-esmeralda">
          <svg className="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar equipo o liga"
            aria-label="Buscar equipo o liga"
            className="w-full border-0 bg-transparent p-0 text-sm focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-xs text-slate-400 hover:text-white">
              Limpiar
            </button>
          )}
        </label>

        {featured.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-bold tracking-widest text-esmeralda">DESTACADOS</h3>
            <div className="grid grid-flow-col auto-cols-[minmax(260px,1fr)] gap-3 overflow-x-auto pb-1 [scrollbar-width:none] 2xl:grid-flow-row 2xl:grid-cols-4">
              {featured.map((e) => (
                <article
                  key={e.id}
                  className="relative flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-br from-pizarra to-noche p-3"
                >
                  <div className="pointer-events-none absolute -right-6 -top-6 text-esmeralda/10">
                    <SportIcon sport={e.sport} className="h-24 w-24" />
                  </div>
                  <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <SportIcon sport={e.sport} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{e.leagueTitle}</span>
                    </span>
                    {now !== null && (
                      <span className="shrink-0">
                        <StartsIn iso={e.commenceTime} now={now} />{" "}
                        <span className="font-mono">{dayLabel(e.commenceTime, now) === "Hoy" ? "" : dayLabel(e.commenceTime, now).split(",")[0] + " · "}{timeLabel(e.commenceTime)}</span>
                      </span>
                    )}
                  </div>
                  <div className="relative mb-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 text-center">
                    <div className="flex min-w-0 flex-col items-center gap-1.5">
                      <TeamKit team={e.homeTeam} sport={e.sport} className="h-12 w-12" />
                      <p className="line-clamp-2 font-display text-[13px] font-bold leading-tight">{e.homeTeam}</p>
                    </div>
                    <span className="mt-4 font-display text-xs font-extrabold text-slate-500">VS</span>
                    <div className="flex min-w-0 flex-col items-center gap-1.5">
                      <TeamKit team={e.awayTeam} sport={e.sport} className="h-12 w-12" />
                      <p className="line-clamp-2 font-display text-[13px] font-bold leading-tight">{e.awayTeam}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex gap-2">
                    {e.outcomes.map((o) => (
                      <OddsButton
                        key={o.outcome}
                        ev={e}
                        outcome={o.outcome}
                        odds={o.odds}
                        active={selected[e.id] === o.outcome}
                        disabled={!bettingOpen}
                        onClick={() => toggle(e.id, o.outcome)}
                      />
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {visible.length === 0 && (
          <p className="rounded-2xl border bg-pizarra p-6 text-center text-sm text-slate-400">
            No hay partidos que coincidan con «{query}».
          </p>
        )}

        {days.map((day) => (
          <section key={day.key} className="flex flex-col gap-3">
            {now !== null && (
              <h3 className="sticky top-[72px] z-10 -mx-1 bg-noche/90 px-1 py-1 font-display text-sm font-bold text-slate-200 backdrop-blur">
                {dayLabel(day.iso, now)}
              </h3>
            )}
            {day.leagues.map((lg) => (
              <div key={lg.key} className="overflow-hidden rounded-2xl border bg-pizarra">
                <header className="flex items-center justify-between gap-3 border-b border-slate-800 bg-noche/50 px-4 py-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <SportIcon sport={lg.sport} className="h-4 w-4 shrink-0 text-esmeralda" />
                    <span className="truncate font-display text-sm font-bold">{lg.title}</span>
                  </span>
                  <span className="hidden w-[228px] shrink-0 grid-cols-3 text-center text-[11px] font-semibold text-slate-500 sm:grid">
                    <span>1</span>
                    <span>X</span>
                    <span>2</span>
                  </span>
                </header>
                <ul>
                  {lg.list.map((e) => {
                    const slots = [e.homeTeam, "Draw", e.awayTeam].map((name) =>
                      e.outcomes.find((o) => o.outcome === name),
                    );
                    return (
                      <li
                        key={e.id}
                        className="flex flex-col gap-2 border-b border-slate-800/70 px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-4"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="w-11 shrink-0 text-center">
                            <p className="font-mono text-xs font-semibold text-slate-300">
                              {now !== null ? timeLabel(e.commenceTime) : " "}
                            </p>
                          </div>
                          <div className="min-w-0 flex-1">
                            {[e.homeTeam, e.awayTeam].map((t) => (
                              <p key={t} className="flex min-w-0 items-center gap-2 py-0.5 text-sm font-semibold">
                                <TeamKit team={t} sport={e.sport} className="h-5 w-5" />
                                <span className="truncate">{t}</span>
                              </p>
                            ))}
                          </div>
                          <StartsIn iso={e.commenceTime} now={now} />
                        </div>
                        <div className="grid w-full shrink-0 grid-cols-3 gap-1.5 sm:w-[228px]">
                          {slots.map((o, i) =>
                            o ? (
                              <OddsButton
                                key={o.outcome}
                                ev={e}
                                outcome={o.outcome}
                                odds={o.odds}
                                active={selected[e.id] === o.outcome}
                                disabled={!bettingOpen}
                                onClick={() => toggle(e.id, o.outcome)}
                              />
                            ) : (
                              <span
                                key={i}
                                className="flex h-12 items-center justify-center rounded-lg border border-dashed border-slate-800 text-xs text-slate-600"
                              >
                                —
                              </span>
                            ),
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>

      {/* Boleto: columna fija en escritorio ancho */}
      <aside className="hidden xl:block">
        <div className="sticky top-24">{slip}</div>
      </aside>

      {/* Boleto en móvil y pantallas medianas: barra inferior y panel desplegable */}
      <div className="xl:hidden">
        {sheetOpen && (
          <div className="fixed inset-0 z-40 flex flex-col justify-end bg-black/60" onClick={() => setSheetOpen(false)}>
            <div className="max-h-[88vh] overflow-y-auto p-2" onClick={(e) => e.stopPropagation()}>
              {slip}
            </div>
          </div>
        )}
        {!sheetOpen && (picks.length > 0 || mensaje?.ok) && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between rounded-2xl bg-esmeralda px-4 py-3 text-noche shadow-2xl shadow-black/60"
          >
            <span className="flex items-center gap-2 font-display font-extrabold">
              <span className="rounded-full bg-noche px-2 py-0.5 text-xs text-esmeralda">{picks.length}</span>
              {picks.length === 0 ? "Apuesta registrada" : picks.length === 1 ? "Simple" : "Combinada"}
            </span>
            <span className="font-mono text-sm font-bold">
              {picks.length > 0 ? `Cuota ${totalOdds.toFixed(2)}` : "Ver"} ↑
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
