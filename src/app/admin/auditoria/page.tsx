import { requireAdmin } from "@/modules/accounts/session";
import { getAudit } from "@/modules/admin/admin.service";
import { fmtDate } from "@/lib/dates";

const LABEL: Record<string, string> = {
  user_create: "Usuario creado",
  user_update: "Usuario editado",
  user_ban: "Usuario bloqueado",
  user_unban: "Usuario reactivado",
  balance_adjust: "Ajuste de saldo",
  event_settle: "Partido liquidado",
  event_void: "Partido anulado",
  limit_decrease: "Límite reducido",
  limit_increase_requested: "Aumento de límite solicitado",
  self_exclusion: "Autoexclusión",
  cash_approve: "Solicitud aprobada",
  cash_reject: "Solicitud rechazada",
};

export default async function AuditoriaPage() {
  await requireAdmin();
  const rows = await getAudit(100);

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Auditoría</h1>
      <p className="mb-4 text-sm text-slate-400">Registro de acciones sensibles. Horario de Madrid.</p>

      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Fecha</th>
              <th className="p-2">Quién</th>
              <th className="p-2">Acción</th>
              <th className="p-2">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-b-0">
                <td className="p-2 text-xs text-slate-400">{fmtDate(r.createdAt)}</td>
                <td className="p-2">{r.actor === "system" ? "Sistema" : (r.actorName ?? r.actor)}</td>
                <td className="p-2">{LABEL[r.action] ?? r.action}</td>
                <td className="max-w-md break-words p-2 font-mono text-xs text-slate-300">
                  {r.details ? JSON.stringify(r.details).slice(0, 220) : "—"}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={4} className="p-4 text-slate-400">Aún no hay registros.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">Se muestran los 100 más recientes.</p>
    </div>
  );
}
