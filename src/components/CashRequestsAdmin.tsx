"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";
import { KIND_LABEL, METHOD_LABEL, REQUEST_STATUS_LABEL } from "@/lib/labels";

export type CashRow = {
  id: string;
  ref: string;
  createdLabel: string;
  userName: string;
  userEmail: string;
  kind: string;
  amount: number;
  method: string;
  details: string | null;
  status: string;
  adminNote: string | null;
};

export function CashRequestsAdmin({ rows }: { rows: CashRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function resolve(r: CashRow, decision: "approve" | "reject") {
    let note = "";
    if (decision === "approve") {
      const text =
        r.kind === "deposit"
          ? `Aprobar el depósito de ${formatMoney(r.amount)} para ${r.userName}.\nSe acreditará en su billetera.`
          : `Marcar como PAGADO el retiro de ${formatMoney(r.amount)} para ${r.userName}.\nDestino: ${r.details ?? "—"}\nHazlo solo si ya enviaste el dinero fuera del sistema.`;
      if (!window.confirm(text + "\n\n¿Confirmas?")) return;
    } else {
      const reason = window.prompt(
        r.kind === "withdrawal"
          ? "Motivo del rechazo (obligatorio). El importe se devolverá al jugador:"
          : "Motivo del rechazo (obligatorio):",
      );
      if (!reason) return;
      note = reason;
    }

    setBusy(true);
    setMsg(null);
    const res = await fetch(`/api/admin/cashier/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? "Solicitud actualizada." : (data.error ?? "Error"));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {msg && <p className="text-sm text-slate-300">{msg}</p>}
      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Ref.</th>
              <th className="p-2">Jugador</th>
              <th className="p-2">Tipo</th>
              <th className="p-2">Importe</th>
              <th className="p-2">Método y destino</th>
              <th className="p-2">Estado</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{r.createdLabel}</td>
                <td className="p-2 font-mono text-xs">{r.ref}</td>
                <td className="p-2">{r.userName}<br /><span className="text-xs text-slate-400">{r.userEmail}</span></td>
                <td className="p-2">{KIND_LABEL[r.kind] ?? r.kind}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(r.amount)}</td>
                <td className="max-w-[220px] break-words p-2 text-xs">
                  {METHOD_LABEL[r.method] ?? r.method}
                  {r.details && <><br /><span className="text-slate-300">{r.details}</span></>}
                </td>
                <td className="p-2">
                  {REQUEST_STATUS_LABEL[r.status] ?? r.status}
                  {r.adminNote && <><br /><span className="text-xs text-slate-400">{r.adminNote}</span></>}
                </td>
                <td className="p-2">
                  {r.status === "pending" ? (
                    <div className="flex flex-wrap gap-1">
                      <button disabled={busy} onClick={() => resolve(r, "approve")} className="rounded bg-esmeralda px-2 py-1 text-xs font-semibold text-noche disabled:opacity-50">
                        {r.kind === "deposit" ? "Aprobar" : "Marcar pagado"}
                      </button>
                      <button disabled={busy} onClick={() => resolve(r, "reject")} className="rounded border border-red-400 px-2 py-1 text-xs text-red-400 disabled:opacity-50">
                        Rechazar
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={8} className="p-4 text-slate-400">No hay solicitudes con este filtro.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
