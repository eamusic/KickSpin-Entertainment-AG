"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CancelRequestButton({ id, kind }: { id: string; kind: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    const text =
      kind === "withdrawal"
        ? "¿Cancelar este retiro? El importe volverá a tu saldo."
        : "¿Cancelar esta solicitud de depósito?";
    if (!window.confirm(text)) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/cashier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", id }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Error");
      return;
    }
    router.refresh();
  }

  return (
    <>
      <button disabled={busy} onClick={cancel} className="rounded border px-2 py-1 text-xs hover:border-red-400 disabled:opacity-50">
        Cancelar
      </button>
      {error && <span className="ml-2 text-xs text-red-400">{error}</span>}
    </>
  );
}
