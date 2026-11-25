import Link from "next/link";
import { requireAdmin } from "@/modules/accounts/session";
import { getTickets } from "@/modules/admin/admin.service";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const ESTADOS: { value: string | null; label: string }[] = [
  { value: null, label: "Todas" },
  { value: "open", label: "Abiertas" },
  { value: "won", label: "Ganadas" },
  { value: "lost", label: "Perdidas" },
  { value: "void", label: "Anuladas" },
];
const LABEL: Record<string, string> = { open: "Abierta", won: "Ganada", lost: "Perdida", void: "Anulada" };

export default async function ApuestasAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  await requireAdmin();
  const { estado } = await searchParams;
  const status = ESTADOS.some((e) => e.value === estado) ? (estado ?? null) : null;
  const tickets = await getTickets(status);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Apuestas</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        {ESTADOS.map((e) => (
          <Link
            key={e.label}
            href={e.value ? `/admin/apuestas?estado=${e.value}` : "/admin/apuestas"}
            className={"rounded-full border px-3 py-1 text-sm " + (status === e.value ? "border-esmeralda text-esmeralda" : "")}
          >
            {e.label}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Jugador</th>
              <th className="p-2">Tipo</th>
              <th className="p-2">Apuesta</th>
              <th className="p-2">Cuota</th>
              <th className="p-2">Pago posible</th>
              <th className="p-2">Pagado</th>
              <th className="p-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id} className="border-b last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(t.createdAt)}</td>
                <td className="p-2">{t.userName}<br /><span className="text-xs text-slate-400">{t.userEmail}</span></td>
                <td className="p-2">{t.type === "single" ? "Simple" : `Combinada (${t.legs})`}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(t.stake)}</td>
                <td className="p-2 font-mono tabular-nums text-ambar">{(t.totalOddsMilli / 1000).toFixed(2)}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(t.potentialPayout)}</td>
                <td className="p-2 font-mono tabular-nums">{formatMoney(t.payout)}</td>
                <td className="p-2">{LABEL[t.status] ?? t.status}</td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr><td colSpan={8} className="p-4 text-slate-400">No hay apuestas con este filtro.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">Se muestran las 100 más recientes. Horario de Madrid.</p>
    </div>
  );
}
