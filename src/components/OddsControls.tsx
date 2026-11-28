"use client";

import { useState } from "react";

type Sport = { key: string; title: string; group: string };

export function OddsControls() {
  const [ligas, setLigas] = useState<Sport[]>([]);
  const [sportKey, setSportKey] = useState("soccer_epl");
  const [forzar, setForzar] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function cargarLigas() {
    setOcupado(true);
    setMensaje(null);
    const res = await fetch("/api/admin/odds/sports");
    const data = await res.json().catch(() => null);
    setOcupado(false);
    if (!res.ok) {
      setMensaje(data?.error ?? "No se pudo cargar la lista de ligas");
      return;
    }
    setLigas(data);
    setMensaje(`${data.length} ligas disponibles. Escribe o elige una en el campo.`);
  }

  async function actualizar() {
    setOcupado(true);
    setMensaje(null);
    const res = await fetch("/api/admin/odds/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sportKey, force: forzar }),
    });
    const data = await res.json().catch(() => null);
    setOcupado(false);
    if (!res.ok) {
      setMensaje(data?.error ?? "Error al actualizar");
      return;
    }
    if (data.skipped) {
      setMensaje("Las cuotas ya estaban al día (caché vigente). No se gastaron créditos.");
      return;
    }
    setMensaje(
      `${data.eventsSaved} partidos guardados · créditos usados: ${data.creditsLastCall ?? "?"} · créditos restantes: ${data.creditsRemaining ?? "?"}`,
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-pizarra p-4">
      <label className="flex flex-col gap-1 text-sm">
        Liga (clave de The Odds API)
        <input
          list="ligas"
          value={sportKey}
          onChange={(e) => setSportKey(e.target.value.trim())}
          className="rounded border p-2"
        />
        <datalist id="ligas">
          {ligas.map((l) => (
            <option key={l.key} value={l.key}>{l.title}</option>
          ))}
        </datalist>
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={forzar} onChange={(e) => setForzar(e.target.checked)} />
        Forzar actualización (ignora el caché de 6 horas; gasta créditos)
      </label>

      <div className="flex flex-wrap gap-2">
        <button disabled={ocupado} onClick={cargarLigas} className="rounded border px-3 py-1.5 text-sm hover:border-esmeralda disabled:opacity-50">
          Ver ligas disponibles
        </button>
        <button disabled={ocupado || !sportKey} onClick={actualizar} className="rounded-lg bg-esmeralda px-3 py-1.5 text-sm font-semibold text-noche disabled:opacity-50">
          {ocupado ? "Trabajando..." : "Actualizar cuotas"}
        </button>
      </div>

      {mensaje && <p className="text-sm text-slate-300">{mensaje}</p>}
    </div>
  );
}