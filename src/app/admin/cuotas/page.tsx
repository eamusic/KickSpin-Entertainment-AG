import { requireAdmin } from "@/modules/accounts/session";
import { OddsControls } from "@/components/OddsControls";

export default async function CuotasPage() {
  await requireAdmin();
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Cuotas</h1>
      <p className="mb-4 text-sm text-slate-400">
        Actualiza las cuotas de una liga desde The Odds API. Cada actualización consume créditos de tu plan; el contador aparece en el resultado.
      </p>
      <OddsControls />
    </div>
  );
}
