import { ResendVerification } from "@/components/ResendVerification";
import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import {
  getWalletSummary,
  testMovementsEnabled,
} from "@/modules/wallet/wallet.service";
import { formatMoney } from "@/lib/money";
import { SignOutButton } from "@/components/SignOutButton";
import { TestMovementButtons } from "@/components/TestMovementButtons";

export default async function PanelPage() {
  const { user } = await requireUser();
  const wallet = await getWalletSummary(user.id);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-2 text-2xl font-bold">Panel del apostador</h1>
      <p className="mb-4">Hola, {user.name} ({user.email})</p>
      {!user.emailVerified && (
        <p className="mb-4 rounded-xl border border-ambar p-3 text-sm text-ambar">
          Tu correo aún no está verificado. Revisa tu bandeja de entrada.
          <ResendVerification email={user.email} />
        </p>
      )}

      <section className="mb-4 rounded-xl border bg-pizarra p-4">
        <p className="text-sm text-slate-400">Saldo</p>
        <p className="text-3xl font-bold">{formatMoney(wallet.balance, wallet.currency)}</p>
      </section>

      {testMovementsEnabled() && <TestMovementButtons />}

      <h2 className="mb-2 mt-4 font-semibold">Últimos movimientos</h2>
      {wallet.entries.length === 0 ? (
        <p className="text-sm text-slate-400">Aún no hay movimientos.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2">Fecha</th>
                <th className="p-2">Tipo</th>
                <th className="p-2">Monto</th>
                <th className="p-2">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {wallet.entries.map((e) => (
                <tr key={e.id} className="border-b">
                  <td className="p-2">{e.createdAt.toLocaleString("es-CO")}</td>
                  <td className="p-2">{e.type}</td>
                  <td className="p-2">{formatMoney(e.amount, wallet.currency)}</td>
                  <td className="p-2">{formatMoney(e.balanceAfter, wallet.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 flex items-center gap-3">
        {user.role === "admin" && (
          <Link href="/admin" className="underline">Ir a administración</Link>
        )}
        <SignOutButton />
      </div>
    </main>
  );
}
