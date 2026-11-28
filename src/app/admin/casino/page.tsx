import { requireAdmin } from "@/modules/accounts/session";
import { getCasinoOverview } from "@/modules/admin/admin.service";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const LABEL: Record<string, string> = { open: "Abierta", settled: "Liquidada", rolled_back: "Revertida" };

export default async function CasinoAdminPage() {
  await requireAdmin();
  const c = await getCasinoOverview();

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Casino</h1>
      <p className="mb-4 text-sm text-slate-400">Últimas 24 horas, en euros. Horario de Madrid.</p>

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-pizarra p-3"><p className="text-xs text-slate-400">Rondas</p><p className="font-mono text-xl tabular-nums">{c.rounds}</p></div>
        <div className="rounded-xl border bg-pizarra p-3"><p className="text-xs text-slate-400">Apostado</p><p className="font-mono text-xl tabular-nums">{formatMoney(c.staked)}</p></div>
        <div className="rounded-xl border bg-pizarra p-3"><p className="text-xs text-slate-400">Premios</p><p className="font-mono text-xl tabular-nums">{formatMoney(c.paid)}</p></div>
        <div className="rounded-xl border bg-pizarra p-3">
          <p className="text-xs text-slate-400">Resultado de la casa</p>
          <p className={"font-mono text-xl tabular-nums " + (c.net >= 0 ? "text-esmeralda" : "text-red-400")}>{formatMoney(c.net)}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Jugador</th>
              <th className="p-2">Juego</th>
              <th className="p-2">Apuesta</th>
              <th className="p-2">Premio</th>
              <th className="p-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {c.rows.map((r) => (
              <tr key={r.id} className="border-b last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(r.createdAt)}</td>
                <td className="p-2">{r.userName}</td>
                <td className="p-2">{r.gameId}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(r.betAmount)}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(r.winAmount)}</td>
                <td className="p-2">{LABEL[r.status] ?? r.status}</td>
              </tr>
            ))}
            {c.rows.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-slate-400">Aún no hay rondas.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">Se muestran las 50 más recientes.</p>
    </div>
  );
}
