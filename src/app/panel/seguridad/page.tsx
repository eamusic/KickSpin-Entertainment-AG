import { requireUser } from "@/modules/accounts/session";
import { PasswordForm } from "@/components/PasswordForm";

export default async function SeguridadPage() {
  await requireUser();
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Seguridad</h1>
      <p className="mb-4 text-sm text-slate-400">
        Al cambiar la contraseña se cierran las sesiones abiertas en otros dispositivos.
      </p>
      <div className="rounded-xl border bg-pizarra p-4">
        <PasswordForm />
      </div>
    </div>
  );
}
