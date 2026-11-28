"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { newRequestId } from "@/lib/request-id";

type Limits = { depositMin: number; depositMax: number; withdrawMin: number; withdrawMax: number };

const eur = (n: number) => n.toLocaleString("es-ES") + " €";
const toCents = (v: string) => Math.round(Number(v.replace(",", ".")) * 100);

export function CashierForms({ limits }: { limits: Limits }) {
  const router = useRouter();
  const [dep, setDep] = useState({ amount: "", method: "agent" });
  const [wd, setWd] = useState({ amount: "", method: "transfer", details: "" });
  const [depId, setDepId] = useState(() => newRequestId());
  const [wdId, setWdId] = useState(() => newRequestId());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(body: object) {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/cashier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    return { ok: res.ok, data };
  }

  async function deposit() {
    const { ok, data } = await post({
      action: "deposit",
      requestId: depId,
      amount: toCents(dep.amount),
      method: dep.method,
    });
    if (!ok) return setMsg({ ok: false, text: data.error ?? "Error" });
    setDep({ ...dep, amount: "" });
    setDepId(newRequestId());
    setMsg({
      ok: true,
      text: `Solicitud de depósito enviada. Tu referencia: ${data.reference}. Un administrador la revisará.`,
    });
    router.refresh();
  }

  async function withdraw() {
    const { ok, data } = await post({
      action: "withdraw",
      requestId: wdId,
      amount: toCents(wd.amount),
      method: wd.method,
      details: wd.details,
    });
    if (!ok) return setMsg({ ok: false, text: data.error ?? "Error" });
    setWd({ ...wd, amount: "", details: "" });
    setWdId(newRequestId());
    setMsg({
      ok: true,
      text: `Solicitud de retiro enviada. Tu referencia: ${data.reference}. El importe queda retenido hasta que se revise.`,
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border bg-pizarra p-4">
          <h2 className="mb-1 font-display font-bold text-esmeralda">Depositar</h2>
          <p className="mb-3 text-xs text-slate-400">
            Entre {eur(limits.depositMin)} y {eur(limits.depositMax)}.
          </p>
          <label className="mb-2 flex flex-col gap-1 text-sm">
            Importe (€)
            <input value={dep.amount} onChange={(e) => setDep({ ...dep, amount: e.target.value })} inputMode="decimal" className="rounded border p-2" />
          </label>
          <label className="mb-3 flex flex-col gap-1 text-sm">
            Método
            <select value={dep.method} onChange={(e) => setDep({ ...dep, method: e.target.value })} className="rounded border bg-noche p-2">
              <option value="agent">Agente / ventanilla</option>
              <option value="transfer">Transferencia</option>
            </select>
          </label>
          <button disabled={busy || !dep.amount} onClick={deposit} className="w-full rounded-lg bg-esmeralda py-2 text-sm font-semibold text-noche disabled:opacity-50">
            Solicitar depósito
          </button>
        </section>

        <section className="rounded-xl border bg-pizarra p-4">
          <h2 className="mb-1 font-display font-bold text-ambar">Retirar</h2>
          <p className="mb-3 text-xs text-slate-400">
            Entre {eur(limits.withdrawMin)} y {eur(limits.withdrawMax)}. El importe se retiene al solicitarlo.
          </p>
          <label className="mb-2 flex flex-col gap-1 text-sm">
            Importe (€)
            <input value={wd.amount} onChange={(e) => setWd({ ...wd, amount: e.target.value })} inputMode="decimal" className="rounded border p-2" />
          </label>
          <label className="mb-2 flex flex-col gap-1 text-sm">
            Método
            <select value={wd.method} onChange={(e) => setWd({ ...wd, method: e.target.value })} className="rounded border bg-noche p-2">
              <option value="transfer">Transferencia</option>
              <option value="agent">Agente / ventanilla</option>
            </select>
          </label>
          <label className="mb-3 flex flex-col gap-1 text-sm">
            Dónde recibir el pago
            <input value={wd.details} onChange={(e) => setWd({ ...wd, details: e.target.value })} placeholder="Cuenta o punto de pago" maxLength={120} className="rounded border p-2" />
          </label>
          <button disabled={busy || !wd.amount} onClick={withdraw} className="w-full rounded-lg border border-ambar py-2 text-sm font-semibold text-ambar disabled:opacity-50">
            Solicitar retiro
          </button>
        </section>
      </div>

      {msg && <p className={"text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")}>{msg.text}</p>}
    </div>
  );
}
