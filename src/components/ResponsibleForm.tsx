"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const PERIODOS: { label: string; value: number | "forever" }[] = [
  { label: "24 horas", value: 1 },
  { label: "7 días", value: 7 },
  { label: "30 días", value: 30 },
  { label: "6 meses", value: 180 },
  { label: "Permanente", value: "forever" },
];

export function ResponsibleForm({ currentEuros }: { currentEuros: number }) {
  const router = useRouter();
  const [limite, setLimite] = useState(String(currentEuros));
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function enviar(body: object, ok: string) {
    setOcupado(true);
    setMensaje(null);
    const res = await fetch("/api/responsible", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setOcupado(false);
    setMensaje(res.ok ? ok : (data.error ?? "Error"));
    router.refresh();
  }

  function excluir(label: string, value: number | "forever") {
    const confirmado = window.confirm(
      `Vas a autoexcluirte por: ${label}.\n\nNo podrás apostar ni jugar durante ese tiempo y NO se puede cancelar ni acortar. ¿Continuar?`,
    );
    if (confirmado) enviar({ action: "exclude", period: value }, "Autoexclusión activada.");
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border bg-pizarra p-4">
        <h2 className="mb-2 font-semibold">Límite diario de apuestas</h2>
        <p className="mb-3 text-sm text-slate-400">
          Bajarlo se aplica al instante. Subirlo se aplica pasadas 24 horas.
        </p>
        <label className="flex items-center gap-2 text-sm">
          Límite (€):
          <input
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
            inputMode="decimal"
            className="w-32 rounded border p-1"
          />
        </label>
        <button
          disabled={ocupado}
          onClick={() =>
            enviar(
              { action: "set_limit", dailyStakeLimit: Math.round(Number(limite.replace(",", ".")) * 100) },
              "Límite actualizado.",
            )
          }
          className="mt-3 rounded-lg bg-esmeralda px-3 py-1.5 text-sm font-semibold text-noche disabled:opacity-50"
        >
          Guardar límite
        </button>
      </section>

      <section className="rounded-xl border bg-pizarra p-4">
        <h2 className="mb-2 font-semibold">Autoexclusión</h2>
        <p className="mb-3 text-sm text-slate-400">
          Si necesitas un descanso, puedes bloquear tu cuenta para apostar y jugar. No se puede deshacer.
        </p>
        <div className="flex flex-wrap gap-2">
          {PERIODOS.map((p) => (
            <button
              key={p.label}
              disabled={ocupado}
              onClick={() => excluir(p.label, p.value)}
              className="rounded border border-red-400 px-3 py-1 text-sm text-red-400 disabled:opacity-50"
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {mensaje && <p className="text-sm">{mensaje}</p>}
    </div>
  );
}
