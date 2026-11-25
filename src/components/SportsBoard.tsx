"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { newRequestId } from "@/lib/request-id";

export type BoardEvent = {
  id: string;
  leagueTitle: string;
  homeTeam: string;
  awayTeam: string;
  commenceTime: string;
  outcomes: { outcome: string; odds: number }[];
};

const QUICK = [5, 10, 25, 50];

const longLabel = (o: string) => (o === "Draw" ? "Empate" : o);

// La hora se formatea en el navegador, para que sea la del jugador y no la del servidor
function Time({ iso }: { iso: string }) {
  const [text, setText] = useState("");
  useEffect(() => {
    setText(
      new Date(iso).toLocaleString("es-ES", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
  }, [iso]);
  return <span>{text || "\u00a0"}</span>;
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
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [stake, setStake] = useState("10");
  const [requestId, setRequestId] = useState(() => newRequestId());
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const groups = new Map<string, BoardEvent[]>();
  for (const e of events) groups.set(e.leagueTitle, [...(groups.get(e.leagueTitle) ?? []), e]);

  const picks = events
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
    });
    const data = await res.json().catch(() => ({}));
    setEnviando(false);
    if (!res.ok) {
      setMensaje(data.error ?? "No se pudo registrar la apuesta");
      return;
    }
    setSelected({});
    setRequestId(newRequestId());
    setMensaje("Apuesta registrada. Puedes verla en «Mis apuestas».");
    router.refresh();
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-4">
        {[...groups.entries()].map(([league, list]) => (
          <section key={league} className="overflow-hidden rounded-xl border bg-pizarra">
            <header className="flex items-center justify-between border-b bg-noche/60 px-3 py-2">
              <h2 className="font-display text-sm font-bold">{league}</h2>
              <div className="flex gap-2 text-xs text-slate-400">
                <span className="w-16 text-center">1</span>
                <span className="w-16 text-center">X</span>
                <span className="w-16 text-center">2</span>
              </div>
            </header>

            <ul>
              {list.map((e) => {
                const slots = [e.homeTeam, "Draw", e.awayTeam].map((name) =>
                  e.outcomes.find((o) => o.outcome === name),
                );
                return (
                  <li key={e.id} className="flex items-center justify-between gap-3 border-b px-3 py-3 last:border-b-0">
                    <div className="min-w-0">
                      <p className="mb-0.5 text-xs text-slate-400"><Time iso={e.commenceTime} /></p>
                      <p className="truncate text-sm font-medium">{e.homeTeam}</p>
                      <p className="truncate text-sm font-medium">{e.awayTeam}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {slots.map((o, i) =>
                        o ? (
                          <button
                            key={o.outcome}
                            disabled={!bettingOpen}
                            title={longLabel(o.outcome)}
                            onClick={() => toggle(e.id, o.outcome)}
                            className={
                              "w-16 rounded border py-2 text-center font-mono text-sm tabular-nums disabled:opacity-40 " +
                              (selected[e.id] === o.outcome
                                ? "border-esmeralda bg-esmeralda font-semibold text-noche"
                                : "bg-noche text-ambar hover:border-esmeralda")
                            }
                          >
                            {o.odds.toFixed(2)}
                          </button>
                        ) : (
                          <span key={i} className="w-16" />
                        ),
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside
        className={
          (picks.length > 0 ? "fixed inset-x-2 bottom-2 z-20 max-h-[70vh] overflow-y-auto " : "hidden ") +
          "lg:sticky lg:inset-x-auto lg:bottom-auto lg:top-24 lg:z-0 lg:block lg:max-h-none lg:self-start"
        }
      >
        <div className="rounded-xl border bg-pizarra p-3 text-sm shadow-lg">
          <p className="mb-2 font-display font-bold">
            Boleto
            {picks.length === 1 && " · Simple"}
            {picks.length > 1 && ` · Combinada (${picks.length})`}
          </p>

          {picks.length === 0 ? (
            <p className="text-slate-400">Elige una cuota para empezar tu apuesta.</p>
          ) : (
            <>
              <ul className="mb-3 flex flex-col gap-2">
                {picks.map((p) => (
                  <li key={p.ev.id} className="flex items-start justify-between gap-2 border-b pb-2 last:border-b-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{longLabel(p.outcome)}</p>
                      <p className="truncate text-xs text-slate-400">
                        {p.ev.homeTeam} vs {p.ev.awayTeam}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-ambar">{p.odds.toFixed(2)}</span>
                      <button
                        aria-label="Quitar"
                        onClick={() => toggle(p.ev.id, p.outcome)}
                        className="text-slate-400 hover:text-red-400"
                      >
                        ✕
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <p className="mb-2 flex justify-between">
                <span className="text-slate-400">Cuota total</span>
                <strong className="font-mono tabular-nums text-ambar">{totalOdds.toFixed(2)}</strong>
              </p>

              <label className="mb-2 flex items-center justify-between gap-2">
                <span className="text-slate-400">Apuesta (€)</span>
                <input
                  value={stake}
                  onChange={(e) => setStake(e.target.value)}
                  inputMode="decimal"
                  className="w-24 rounded border p-1 text-right font-mono"
                />
              </label>

              <div className="mb-3 flex gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    onClick={() => setStake(String(q))}
                    className="flex-1 rounded border py-1 text-xs hover:border-esmeralda"
                  >
                    {q} €
                  </button>
                ))}
              </div>

              <p className="mb-3 flex justify-between">
                <span className="text-slate-400">Pago posible</span>
                <strong className="font-mono tabular-nums text-esmeralda">{formatMoney(posible)}</strong>
              </p>

              <button
                disabled={enviando || !stakeOk}
                onClick={apostar}
                className="w-full rounded-lg bg-esmeralda py-2 font-semibold text-noche disabled:opacity-50"
              >
                {enviando ? "Enviando..." : loggedIn ? "Apostar" : "Entra para apostar"}
              </button>
            </>
          )}

          {mensaje && (
            <p className="mt-3 text-xs text-slate-300">
              {mensaje}{" "}
              {mensaje.startsWith("Apuesta registrada") && (
                <Link href="/apuestas" className="underline">Ver</Link>
              )}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
