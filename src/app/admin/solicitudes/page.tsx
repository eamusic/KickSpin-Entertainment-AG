import { requireAdmin } from "@/modules/accounts/session";

export default async function SolicitudesPage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Solicitudes</h1>
      <div className="rounded-xl border bg-pizarra p-4 text-sm text-slate-300">
        Aquí se aprobarán o rechazarán los depósitos y retiros solicitados por los jugadores. Esta sección se activa con la billetera del jugador (siguiente bloque).
      </div>
    </div>
  );
}
