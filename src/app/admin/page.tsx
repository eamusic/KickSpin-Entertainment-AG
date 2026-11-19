import { headers } from "next/headers";
import { auth } from "@/modules/accounts/auth";
import { requireAdmin } from "@/modules/accounts/session";
import { SignOutButton } from "@/components/SignOutButton";

export default async function AdminPage() {
  await requireAdmin();
  const { users, total } = await auth.api.listUsers({
    query: { limit: 50 },
    headers: await headers(),
  });

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Administración</h1>
      <p className="mb-2 text-sm">Usuarios registrados: {total}</p>
      <div className="mb-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b"><th className="p-2">Nombre</th><th className="p-2">Correo</th><th className="p-2">Rol</th><th className="p-2">Bloqueado</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b">
                <td className="p-2">{u.name}</td>
                <td className="p-2">{u.email}</td>
                <td className="p-2">{u.role}</td>
                <td className="p-2">{u.banned ? "Sí" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SignOutButton />
    </main>
  );
}
