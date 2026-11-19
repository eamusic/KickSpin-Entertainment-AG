import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { SignOutButton } from "@/components/SignOutButton";

export default async function PanelPage() {
  const { user } = await requireUser();
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-2 text-2xl font-bold">Panel del apostador</h1>
      <p className="mb-4">Hola, {user.name} ({user.email})</p>
      <p className="mb-4 text-sm text-gray-600">Saldo, historial y límites llegarán con la billetera.</p>
      <div className="flex items-center gap-3">
        {user.role === "admin" && (
          <Link href="/admin" className="underline">Ir a administración</Link>
        )}
        <SignOutButton />
      </div>
    </main>
  );
}
