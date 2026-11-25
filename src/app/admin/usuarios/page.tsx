import { requireAdmin } from "@/modules/accounts/session";
import { searchUsers } from "@/modules/admin/admin.service";
import { fmtDate } from "@/lib/dates";
import { UsersTable } from "@/components/UsersTable";

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user: me } = await requireAdmin();
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 80);
  const rows = await searchUsers(term);

  const users = rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role ?? "user",
    banned: !!u.banned,
    banReason: u.banReason,
    emailVerified: u.emailVerified,
    createdLabel: fmtDate(u.createdAt),
    balance: u.balance ?? 0,
  }));

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Usuarios</h1>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={term} placeholder="Buscar por nombre o correo" className="w-full max-w-sm rounded border p-2 text-sm" />
        <button className="rounded border px-3 py-2 text-sm hover:border-esmeralda">Buscar</button>
      </form>
      <UsersTable users={users} currentUserId={me.id} />
    </div>
  );
}
