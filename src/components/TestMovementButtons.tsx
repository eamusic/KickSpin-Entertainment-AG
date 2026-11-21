"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function TestMovementButtons() {
  const router = useRouter();
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function mover(direction: "credit" | "debit", amount: number) {
    setMensaje(null);
    const res = await fetch("/api/wallet/test-movement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction, amount }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMensaje(data.error ?? "Error");
      return;
    }
    router.refresh();
  }

  return (
    <div className="my-4 rounded border border-dashed p-3 text-sm">
      <p className="mb-2 font-medium">Dinero de prueba (solo desarrollo)</p>
      <div className="flex flex-wrap gap-2">
        <button className="rounded border px-3 py-1" onClick={() => mover("credit", 5_000_000)}>
          + $50.000
        </button>
        <button className="rounded border px-3 py-1" onClick={() => mover("debit", 1_000_000)}>
          − $10.000
        </button>
        <button className="rounded border px-3 py-1" onClick={() => mover("debit", 999_999_900)}>
          − monto excesivo
        </button>
      </div>
      {mensaje && <p className="mt-2 text-red-400">{mensaje}</p>}
    </div>
  );
}
