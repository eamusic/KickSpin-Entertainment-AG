"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type EventView = {
  id: string;
  leagueTitle: string;
  homeTeam: string;
  awayTeam: string;
  commenceTime: string;
};

export function SettleControls({ events }: { events: EventView[] }) {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function llamar(url: string, body: object) {
    setOcupado(true);
    setMensaje(null);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setOcupado(false);
    setMensaje(res.ok ? JSON.stringify(data) : (data.error ?? "Error"));
    router.refresh();
  }

  function liquidar(ev: EventView, outcome: string | null, etiqueta: string) {
    const ok = window.confirm(
      `${ev.homeTeam} vs ${ev.awayTeam}\n\nResultado: ${etiqueta}\n\nEsto paga o cierra los boletos y NO se puede deshacer. ¿Continuar?`,
    );
    if (!ok) return;
    llamar("/api/admin/settlement/event", {
      eventId: ev.id,
      ...(outcome === null ? { void: true } : { outcome }),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <button
        disabled={ocupado || events.length === 0}
        onClick={() => llamar("/api/admin/settlement/run", {})}
        className="rounded-lg border px-3 py-2 text-sm hover:border-esmeralda disabled:opacity-50"
      >
        Consultar marcadores automáticos (gasta créditos de la API)
      </button>

      {events.length === 0 && (
        <p className="text-sm text-slate-400">No hay partidos con apuestas abiertas ya empezados.</p>
      )}

      {events.map((ev) => (
        <div key={ev.id} className="rounded-xl border bg-pizarra p-3 text-sm">
          <p className="text-xs text-slate-400">
            {ev.leagueTitle} · {new Date(ev.commenceTime).toLocaleString("es-CO")}
          </p>
          <p className="mb-2 font-medium">{ev.homeTeam} vs {ev.awayTeam}</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={ocupado} className="rounded border px-2 py-1" onClick={() => liquidar(ev, ev.homeTeam, ev.homeTeam)}>
              Gana {ev.homeTeam}
            </button>
            <button disabled={ocupado} className="rounded border px-2 py-1" onClick={() => liquidar(ev, "Draw", "Empate")}>
              Empate
            </button>
            <button disabled={ocupado} className="rounded border px-2 py-1" onClick={() => liquidar(ev, ev.awayTeam, ev.awayTeam)}>
              Gana {ev.awayTeam}
            </button>
            <button disabled={ocupado} className="rounded border border-red-400 px-2 py-1 text-red-400" onClick={() => liquidar(ev, null, "ANULAR partido")}>
              Anular
            </button>
          </div>
        </div>
      ))}

      {mensaje && <p className="break-all font-mono text-xs text-slate-300">{mensaje}</p>}
    </div>
  );
}
