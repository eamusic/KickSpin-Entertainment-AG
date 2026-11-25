import { requireAdmin } from "@/modules/accounts/session";
import { getPendingEvents } from "@/modules/bets/settlement.service";
import { SettleControls } from "@/components/SettleControls";

export default async function LiquidacionPage() {
  await requireAdmin();
  const events = await getPendingEvents();

  const view = events.map((e) => ({
    id: e.id,
    leagueTitle: e.leagueTitle,
    homeTeam: e.homeTeam,
    awayTeam: e.awayTeam,
    commenceTime: e.commenceTime.toISOString(),
  }));

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Liquidación de apuestas</h1>
      <p className="mb-4 text-sm text-slate-400">
        Partidos ya empezados con apuestas abiertas. Liquidar paga o cierra los boletos y no se puede deshacer.
      </p>
      <SettleControls events={view} />
    </div>
  );
}
