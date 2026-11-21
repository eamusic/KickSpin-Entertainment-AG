"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MockCasino() {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function jugar(amount: number) {
    setMensaje(null);
    setCargando(true);
    const res = await fetch("/api/casino/mock/play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, scenario: "normal" }),
    });
    const data = await res.json().catch(() => ({}));
    setCargando(false);
    if (!res.ok) {
      setMensaje(data.error ?? "Error");
      return;
    }
    setMensaje(data.round.win > 0 ? "¡Ganaste!" : "Perdiste esta vez");
    router.refresh();
  }

  return (
    <div className="rounded-xl border bg-pizarra p-4">
      <p className="mb-2 font-medium">Moneda de la suerte (demo, sin dinero real)</p>
      <div className="flex gap-2">
        <button disabled={cargando} className="rounded border px-3 py-1 disabled:opacity-50" onClick={() => jugar(100_000)}>
          Apostar $1.000
        </button>
        <button disabled={cargando} className="rounded border px-3 py-1 disabled:opacity-50" onClick={() => jugar(500_000)}>
          Apostar $5.000
        </button>
      </div>
      {mensaje && <p className="mt-2 text-sm">{mensaje}</p>}
    </div>
  );
}
