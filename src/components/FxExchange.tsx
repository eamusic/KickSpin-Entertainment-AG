"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";

type Cur = "EUR" | "CHF" | "USD";
const CURS: Cur[] = ["EUR", "CHF", "USD"];

export function FxExchange({
  balances,
  available,
  marginPercent,
}: {
  balances: { currency: Cur; balance: number }[];
  available: boolean;
  marginPercent: number;
}) {
  const router = useRouter();
  const [from, setFrom] = useState<Cur>("EUR");
  const [to, setTo] = useState<Cur>("CHF");
  const [text, setText] = useState("");
  const [quote, setQuote] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  const amount = Math.round(Number(text.replace(",", ".")) * 100);
  const valid = Number.isSafeInteger(amount) && amount >= 100 && from !== to;
  const fromBalance = balances.find((b) => b.currency === from)?.balance ?? 0;

  useEffect(() => {
    setQuote(null);
    if (!available || !valid) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/fx/quote?from=${from}&to=${to}&amount=${amount}`, { signal: ctrl.signal });
        const data = await res.json();
        if (res.ok) { setQuote(data.received); setMsg(null); }
        else setMsg({ ok: false, text: data.error ?? "Error" });
      } catch { /* petición cancelada */ }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [from, to, amount, valid, available]);

  async function submit() {
    if (!valid || quote == null) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/fx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, from, to, amount, minReceive: quote }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ ok: false, text: data.error ?? "Error" }); return; }
      setMsg({ ok: true, text: `Cambio hecho: ${formatMoney(data.sent, from)} → ${formatMoney(data.received, to)}` });
      setText(""); setQuote(null); setRequestId(crypto.randomUUID());
      router.refresh();
    } catch {
      setMsg({ ok: false, text: "No se pudo conectar" });
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full min-w-0 rounded border bg-noche px-3 py-2";
  return (
    <section className="mb-4 min-w-0 rounded-xl border bg-pizarra p-4">
      <h2 className="mb-1 font-semibold">Cambio de moneda</h2>
      {!available ? (
        <p className="text-sm text-slate-400">El cambio de moneda todavía no está disponible.</p>
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-400">
            Comisión del {marginPercent.toLocaleString("es-ES")} % incluida en la tasa. Las apuestas y el casino se juegan en euros.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block min-w-0 text-sm">De
              <select className={field} value={from} onChange={(e) => setFrom(e.target.value as Cur)}>
                {CURS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block min-w-0 text-sm">A
              <select className={field} value={to} onChange={(e) => setTo(e.target.value as Cur)}>
                {CURS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block min-w-0 text-sm">Importe
              <input className={field} inputMode="decimal" placeholder="0,00" value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          </div>
          <p className="mt-2 text-xs text-slate-400">Disponible: {formatMoney(fromBalance, from)}</p>
          {valid && quote != null && (
            <p className="mt-2 text-sm">Recibirás <b className="font-mono">{formatMoney(quote, to)}</b></p>
          )}
          <button
            onClick={submit}
            disabled={busy || !valid || quote == null || amount > fromBalance}
            className="mt-3 w-full rounded bg-esmeralda px-4 py-2 font-semibold text-noche disabled:opacity-50 sm:w-auto"
          >
            {busy ? "Cambiando…" : "Cambiar"}
          </button>
        </>
      )}
      {msg && <p className={"mt-2 text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")} role="alert">{msg.text}</p>}
    </section>
  );
}
