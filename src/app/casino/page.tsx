import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getWalletSummary } from "@/modules/wallet/wallet.service";
import { mockCasinoEnabled } from "@/modules/casino/mock-provider";
import { CasinoGames } from "@/components/CasinoGames";

export default async function CasinoPage() {
  const { user } = await requireUser();
  const wallet = await getWalletSummary(user.id, 5);

  return (
    <main className="mx-auto min-w-0 max-w-2xl p-4 sm:p-6">
      <h1 className="mb-4 text-2xl font-bold">Casino</h1>
      {mockCasinoEnabled() ? (
        <CasinoGames initialBalance={wallet.balance} currency={wallet.currency} />
      ) : (
        <p className="text-sm text-slate-400">Casino no disponible.</p>
      )}
      <p className="mt-6 text-xs text-slate-500">
        Modo demostración con dinero de prueba. Resultados generados en el servidor.
      </p>
      <p className="mt-4"><Link href="/panel" className="underline">Volver al panel</Link></p>
    </main>
  );
}
