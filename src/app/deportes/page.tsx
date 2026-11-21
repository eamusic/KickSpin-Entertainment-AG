import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { listUpcomingWithOdds } from "@/modules/sportsbook/sportsbook.service";
import { getWalletSummary } from "@/modules/wallet/wallet.service";
import { formatMoney } from "@/lib/money";
import { BetSlip } from "@/components/BetSlip";

export default async function DeportesPage() {
  const { user } = await requireUser();
  const [events, wallet] = await Promise.all([
    listUpcomingWithOdds(30),
    getWalletSummary(user.id, 1),
  ]);

  const view = events.map((e) => ({
    id: e.id,
    leagueTitle: e.leagueTitle,
    homeTeam: e.homeTeam,
    awayTeam: e.awayTeam,
    commenceTime: e.commenceTime.toISOString(),
    outcomes: e.outcomes,
  }));

  return (
    <main className="mx-auto max-w-2xl p-6 pb-56">
      <h1 className="mb-1 text-2xl font-bold">Deportes</h1>
      <p className="mb-4 text-sm">Saldo: {formatMoney(wallet.balance, wallet.currency)}</p>
      {view.length === 0 ? (
        <p className="text-sm text-slate-400">Aún no hay partidos con cuotas.</p>
      ) : (
        <BetSlip events={view} />
      )}
      <p className="mt-6 flex gap-4">
        <Link href="/apuestas" className="underline">Mis apuestas</Link>
        <Link href="/panel" className="underline">Volver al panel</Link>
      </p>
    </main>
  );
}
