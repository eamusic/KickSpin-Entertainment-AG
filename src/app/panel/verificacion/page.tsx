import { requireUser } from "@/modules/accounts/session";

export default async function VerificacionPage() {
  await requireUser();
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Verificación de identidad</h1>
      <div className="rounded-xl border bg-pizarra p-4 text-sm text-slate-300">
        <p className="mb-2 font-semibold text-ambar">Próximamente</p>
        <p>
          Aquí podrás verificar tu identidad y tu edad con un documento. La verificación será obligatoria antes de operar con dinero real y para retirar fondos.
        </p>
      </div>
    </div>
  );
}
