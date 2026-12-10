"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Row = { currency: "CHF" | "USD"; value: string; updatedAt: string | null };

export function FxRatesForm({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(Object.fromEntries(rows.map((r) => [r.currency, r.value])));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function save(currency: string) {
    setBusy(currency); setMsg(null);
    try {
      const res = await fetch("/api/admin/fx", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency, value: values[currency] }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ ok: false, text: data.error ?? "Error" }); return; }
      setMsg({ ok: true, text: `Tasa de ${currency} guardada` });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: "No se pudo conectar" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.currency} className="min-w-0 rounded-xl border bg-pizarra p-3">
          <p className="mb-2 text-sm">1 EUR = <b>{r.currency}</b></p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="w-full min-w-0 rounded border bg-noche px-3 py-2 font-mono sm:max-w-xs"
              inputMode="decimal"
              placeholder="por ejemplo 0,93"
              value={values[r.currency]}
              onChange={(e) => setValues({ ...values, [r.currency]: e.target.value })}
            />
            <button
              onClick={() => save(r.currency)}
              disabled={busy === r.currency}
              className="rounded bg-esmeralda px-4 py-2 font-semibold text-noche disabled:opacity-50"
            >
              {busy === r.currency ? "Guardando…" : "Guardar"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400">{r.updatedAt ? `Última actualización: ${r.updatedAt}` : "Sin configurar"}</p>
        </div>
      ))}
      {msg && <p className={"text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")} role="alert">{msg.text}</p>}
    </div>
  );
}
