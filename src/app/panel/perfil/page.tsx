import { requireUser } from "@/modules/accounts/session";
import { fmtDate } from "@/lib/dates";
import { ProfileForm } from "@/components/ProfileForm";

export default async function PerfilPage() {
  const { user } = await requireUser();
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Perfil</h1>
      <div className="mb-4 rounded-xl border bg-pizarra p-4 text-sm">
        <p><span className="text-slate-400">Correo:</span> {user.email}</p>
        <p><span className="text-slate-400">Tipo de cuenta:</span> {user.role === "admin" ? "Administrador" : "Apostador"}</p>
        <p><span className="text-slate-400">Alta:</span> {fmtDate(user.createdAt)}</p>
        <p className="mt-2 text-xs text-slate-400">Para cambiar el correo, contacta con soporte.</p>
      </div>
      <div className="rounded-xl border bg-pizarra p-4">
        <ProfileForm name={user.name} />
      </div>
    </div>
  );
}
