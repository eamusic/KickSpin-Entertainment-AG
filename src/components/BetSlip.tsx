"use client";
import { newRequestId } from "@/lib/request-id";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";

type EventView = {
  id: string;
  leagueTitle: string;
  homeTeam: string;
  awayTeam: string;
  commenceTime: string;
  outcomes: { outcome: string; odds: number }[];
};

const label = (o: string) => (o === "Draw" ? "Empate" : o);

export function BetSlip({ events }: { events: EventView[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [stakePesos, setStakePesos] = useState("5000");
  const [requestId, setRequestId] = useState(() => newRequestId());
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const picks = events
    .filter((e) => selected[e.id])
    .map((e) => ({
      ev: e,
      outcome: selected[e.id],
      odds: e.outcomes.find((o) => o.outcome === selected[e.id])?.odds ?? 1,
    }));
  // Solo informativo: el servidor vuelve a calcular todo
  const totalOdds = picks.reduce((acc, p) => acc * p.odds, 1);
  const stakeCents = Math.round(Number(stakePesos) * 100);
  const posible = Number.isFinite(stakeCents) ? Math.floor(stakeCents * totalOdds) : 0;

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
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {events.map((e) => (
          <li key={e.id} className="rounded-xl border bg-pizarra p-3">
            <p className="text-xs text-slate-400">
              {e.leagueTitle} · {new Date(e.commenceTime).toLocaleString("es-CO")}
            </p>
            <p className="mb-2 font-medium">{e.homeTeam} vs {e.awayTeam}</p>
            <div className="flex flex-wrap gap-2 text-sm">
              {e.outcomes.map((o) => (
                <button
                  key={o.outcome}
                  onClick={() => toggle(e.id, o.outcome)}
                  className={
                    "rounded border px-2 py-1 " +
                    (selected[e.id] === o.outcome ? "bg-esmeralda text-noche font-semibold" : "")
                  }
                >
                  {label(o.outcome)}: <strong className={"font-mono tabular-nums " + (selected[e.id] === o.outcome ? "" : "text-ambar")}>{o.odds.toFixed(2)}</strong>
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {picks.length > 0 && (
        <div className="sticky bottom-2 rounded border bg-pizarra p-3 text-sm shadow">
          <p className="mb-1 font-semibold">
            {picks.length === 1 ? "Apuesta simple" : `Combinada de ${picks.length}`}
          </p>
          <ul className="mb-2">
            {picks.map((p) => (
              <li key={p.ev.id}>
                {label(p.outcome)} ({p.ev.homeTeam} vs {p.ev.awayTeam}) @ {p.odds.toFixed(2)}
              </li>
            ))}
          </ul>
          <p>Cuota total: <strong>{totalOdds.toFixed(2)}</strong></p>
          <label className="my-2 flex items-center gap-2">
            Apuesta ($):
            <input
              value={stakePesos}
              onChange={(e) => setStakePesos(e.target.value)}
              inputMode="numeric"
              className="w-28 rounded border p-1"
            />
          </label>
          <p className="mb-2">Pago posible: <strong>{formatMoney(posible)}</strong></p>
          <button
            disabled={enviando}
            onClick={apostar}
            className="rounded bg-esmeralda px-3 py-1 text-noche font-semibold disabled:opacity-50"
          >
            {enviando ? "Enviando..." : "Apostar"}
          </button>
        </div>
      )}
      {mensaje && <p className="text-sm">{mensaje}</p>}
    </div>
  );
}
