import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getWalletSummary } from "@/modules/wallet/wallet.service";
import { mockCasinoEnabled } from "@/modules/casino/mock-provider";
import { formatMoney } from "@/lib/money";
import { MockCasino } from "@/components/MockCasino";

export default async function CasinoPage() {
  const { user } = await requireUser();
  const wallet = await getWalletSummary(user.id, 5);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-2 text-2xl font-bold">Casino</h1>
      <p className="mb-4 text-xl">Saldo: {formatMoney(wallet.balance, wallet.currency)}</p>
      {mockCasinoEnabled() ? (
        <MockCasino />
      ) : (
        <p className="text-sm text-slate-400">Casino no disponible.</p>
      )}
      <p className="mt-6"><Link href="/panel" className="underline">Volver al panel</Link></p>
    </main>
  );
}
