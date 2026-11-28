import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getMyTickets } from "@/modules/bets/bets.service";
import { getPlayerState } from "@/modules/responsible/responsible.service";
import { getWalletSummary, testMovementsEnabled } from "@/modules/wallet/wallet.service";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { MOVEMENT_LABEL } from "@/lib/labels";
import { TestMovementButtons } from "@/components/TestMovementButtons";

export default async function PanelPage() {
  const { user } = await requireUser();
  const [wallet, tickets, limits] = await Promise.all([
    getWalletSummary(user.id, 5),
    getMyTickets(user.id, 50),
    getPlayerState(user.id),
  ]);
  const open = tickets.filter((t) => t.status === "open").length;
  const available = Math.max(0, limits.effectiveLimit - limits.usedLast24h);

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Hola, {user.name}</h1>
      <p className="mb-4 text-sm text-slate-400">{user.email}</p>

      {limits.excludedUntil && (
        <p className="mb-4 rounded-xl border border-red-400 p-3 text-sm text-red-400">
          Tu cuenta está autoexcluida{" "}
          {limits.excludedUntil.getFullYear() >= 9000
            ? "de forma permanente."
            : `hasta ${fmtDate(limits.excludedUntil)}.`}
        </p>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-pizarra p-3">
          <p className="text-xs text-slate-400">Saldo</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-esmeralda">
            {formatMoney(wallet.balance, wallet.currency)}
          </p>
        </div>
        <div className="rounded-xl border bg-pizarra p-3">
          <p className="text-xs text-slate-400">Apuestas abiertas</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">{open}</p>
        </div>
        <div className="rounded-xl border bg-pizarra p-3">
          <p className="text-xs text-slate-400">Disponible hoy (límite)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">{formatMoney(available)}</p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link href="/panel/billetera" className="rounded-lg bg-esmeralda px-3 py-2 font-semibold text-noche">Depositar o retirar</Link>
        <Link href="/" className="rounded-lg border px-3 py-2 hover:border-esmeralda">Apostar</Link>
        <Link href="/casino" className="rounded-lg border px-3 py-2 hover:border-esmeralda">Casino</Link>
      </div>

      {testMovementsEnabled() && <TestMovementButtons />}

      <h2 className="mb-2 mt-4 font-semibold">Últimos movimientos</h2>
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
            {wallet.entries.map((e) => (
              <tr key={e.id} className="border-b last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(e.createdAt)}</td>
                <td className="p-2">{MOVEMENT_LABEL[e.type] ?? e.type}</td>
                <td className={"p-2 font-mono tabular-nums " + (e.amount >= 0 ? "text-esmeralda" : "")}>
                  {e.amount > 0 ? "+" : ""}{formatMoney(e.amount, wallet.currency)}
                </td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(e.balanceAfter, wallet.currency)}</td>
              </tr>
            ))}
            {wallet.entries.length === 0 && (
              <tr><td colSpan={4} className="p-4 text-slate-400">Aún no hay movimientos.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
