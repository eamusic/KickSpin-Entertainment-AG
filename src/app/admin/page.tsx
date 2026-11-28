import Link from "next/link";
import { requireAdmin } from "@/modules/accounts/session";
import { getDashboard } from "@/modules/admin/admin.service";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="rounded-xl border bg-pizarra p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={"font-mono text-xl font-semibold tabular-nums " + (tone ?? "")}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default async function AdminHome() {
  await requireAdmin();
  const d = await getDashboard();

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">Resumen</h1>
      <p className="mb-4 text-sm text-slate-400">Últimas 24 horas, en euros. Horario de Madrid.</p>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi label="Usuarios" value={String(d.users)} hint={`${d.usersBanned} bloqueados`} />
        <Kpi label="Apuestas abiertas" value={String(d.openTickets)} />
        <Kpi label="Saldo de jugadores (EUR)" value={formatMoney(d.playerBalances)} hint="Dinero que la casa debe a sus jugadores" />
        <Kpi label="Apostado (24 h)" value={formatMoney(d.staked24h)} />
        <Kpi label="Pagado en premios (24 h)" value={formatMoney(d.paid24h)} />
        <Kpi
          label="Resultado de la casa (24 h)"
          value={formatMoney(d.houseNet24h)}
          hint="Apostado menos devoluciones y premios"
          tone={d.houseNet24h >= 0 ? "text-esmeralda" : "text-red-400"}
        />
      </div>

      <h2 className="mb-2 font-semibold">Pendiente</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/liquidacion" className="rounded-xl border bg-pizarra p-3 text-sm hover:border-esmeralda">
          <p className="font-display font-bold text-esmeralda">Liquidación</p>
          <p className="text-slate-400">
            {d.pendingEvents > 0
              ? `${d.pendingEvents} partido(s) con apuestas abiertas ya empezados.`
              : "No hay partidos pendientes de liquidar."}
          </p>
        </Link>
        <Link href="/admin/cuotas" className="rounded-xl border bg-pizarra p-3 text-sm hover:border-esmeralda">
          <p className="font-display font-bold text-esmeralda">Cuotas</p>
          <p className="text-slate-400">Última actualización: {fmtDate(d.lastOddsUpdate)}</p>
        </Link>
      </div>
    </div>
  );
}
