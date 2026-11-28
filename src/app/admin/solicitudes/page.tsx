import Link from "next/link";
import { requireAdmin } from "@/modules/accounts/session";
import { getRequestsForAdmin, refCode } from "@/modules/cashier/cashier.service";
import { fmtDate } from "@/lib/dates";
import { CashRequestsAdmin } from "@/components/CashRequestsAdmin";

const TABS = [
  { value: "pending", label: "Pendientes", href: "/admin/solicitudes" },
  { value: "approved", label: "Aprobadas", href: "/admin/solicitudes?estado=approved" },
  { value: "rejected", label: "Rechazadas", href: "/admin/solicitudes?estado=rejected" },
  { value: "cancelled", label: "Canceladas", href: "/admin/solicitudes?estado=cancelled" },
  { value: "all", label: "Todas", href: "/admin/solicitudes?estado=todas" },
];

export default async function SolicitudesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  await requireAdmin();
  const { estado } = await searchParams;
  const current =
    estado === "todas" ? "all" : ["approved", "rejected", "cancelled"].includes(estado ?? "") ? estado! : "pending";
  const rows = await getRequestsForAdmin(current === "all" ? null : current);

  const view = rows.map((r) => ({
    id: r.id,
    ref: refCode(r.id),
    createdLabel: fmtDate(r.createdAt),
    userName: r.userName,
    userEmail: r.userEmail,
    kind: r.kind,
    amount: r.amount,
    method: r.method,
    details: r.details,
    status: r.status,
    adminNote: r.adminNote,
  }));

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Solicitudes</h1>
      <p className="mb-4 text-sm text-slate-400">
        Depósitos y retiros de los jugadores. Aprobar un depósito acredita el saldo. Un retiro ya tiene el dinero retenido: «Marcar pagado» confirma que lo enviaste, y «Rechazar» se lo devuelve al jugador.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={t.href}
            className={"rounded-full border px-3 py-1 text-sm " + (current === t.value ? "border-esmeralda text-esmeralda" : "")}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <CashRequestsAdmin rows={view} />
      <p className="mt-2 text-xs text-slate-400">Se muestran las 100 más recientes. Horario de Madrid.</p>
    </div>
  );
}
