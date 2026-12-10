import { requireUser } from "@/modules/accounts/session";
import { cashLimits, getMyRequests, refCode } from "@/modules/cashier/cashier.service";
import { getBalances, getWalletSummary } from "@/modules/wallet/wallet.service";
import { isDemo } from "@/modules/demo/demo";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { KIND_LABEL, METHOD_LABEL, MOVEMENT_LABEL, REQUEST_STATUS_LABEL } from "@/lib/labels";
import { CashierForms } from "@/components/CashierForms";
import { CancelRequestButton } from "@/components/CancelRequestButton";
import { FxExchange } from "@/components/FxExchange";
import { getFxInfo } from "@/modules/wallet/fx.service";

export default async function BilleteraPage() {
  const { user } = await requireUser();
  const [summary, balances, requests] = await Promise.all([
    getWalletSummary(user.id, 30),
    getBalances(user.id),
    getMyRequests(user.id),
  ]);
  const fx = await getFxInfo();
  const L = cashLimits();
  const limits = {
    depositMin: L.depositMin / 100,
    depositMax: L.depositMax / 100,
    withdrawMin: L.withdrawMin / 100,
    withdrawMax: L.withdrawMax / 100,
  };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Billetera</h1>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {balances.map((b) => (
          <div key={b.currency} className={"rounded-xl border bg-pizarra p-3 " + (b.currency === "EUR" ? "border-esmeralda" : "")}>
            <p className="text-xs text-slate-400">{b.currency}{b.currency === "EUR" ? " · moneda de juego" : ""}</p>
            <p className="font-mono text-xl font-semibold tabular-nums">{formatMoney(b.balance, b.currency)}</p>
          </div>
        ))}
      </div>
      <FxExchange balances={balances} available={fx.available} marginPercent={fx.marginPercent} />

      {isDemo() && (
        <p className="mb-4 rounded-xl border border-ambar p-3 text-sm text-ambar">
          Demo: no hay pasarela de pago real. Un administrador aprueba las solicitudes desde Administración → Solicitudes.
        </p>
      )}

      <CashierForms limits={limits} />

      <h2 className="mb-2 mt-8 font-semibold">Mis solicitudes</h2>
      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Ref.</th>
              <th className="p-2">Tipo</th>
              <th className="p-2">Importe</th>
              <th className="p-2">Método</th>
              <th className="p-2">Estado</th>
              <th className="p-2"></th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(r.createdAt)}</td>
                <td className="p-2 font-mono text-xs">{refCode(r.id)}</td>
                <td className="p-2">{KIND_LABEL[r.kind] ?? r.kind}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(r.amount)}</td>
                <td className="p-2 text-xs">{METHOD_LABEL[r.method] ?? r.method}</td>
                <td className="p-2">
                  {REQUEST_STATUS_LABEL[r.status] ?? r.status}
                  {r.adminNote && <><br /><span className="text-xs text-slate-400">{r.adminNote}</span></>}
                </td>
                <td className="p-2">{r.status === "pending" && <CancelRequestButton id={r.id} kind={r.kind} />}</td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={7} className="p-4 text-slate-400">Aún no has hecho solicitudes.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mb-2 mt-8 font-semibold">Movimientos (euros)</h2>
      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[460px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Tipo</th>
              <th className="p-2">Importe</th>
              <th className="p-2">Saldo</th>
            </tr>
          </thead>
          <tbody>
            {summary.entries.map((e) => (
              <tr key={e.id} className="border-b last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(e.createdAt)}</td>
                <td className="p-2">{MOVEMENT_LABEL[e.type] ?? e.type}</td>
                <td className={"p-2 font-mono tabular-nums " + (e.amount >= 0 ? "text-esmeralda" : "")}>
                  {e.amount > 0 ? "+" : ""}{formatMoney(e.amount)}
                </td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(e.balanceAfter)}</td>
              </tr>
            ))}
            {summary.entries.length === 0 && (
              <tr><td colSpan={4} className="p-4 text-slate-400">Aún no hay movimientos.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">Se muestran los 30 más recientes. Horario de Madrid.</p>
    </div>
  );
}
