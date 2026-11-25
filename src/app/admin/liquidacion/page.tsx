import Link from "next/link";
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
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Liquidación de apuestas</h1>
      <p className="mb-4"><Link href="/admin/cuotas" className="underline">Actualizar cuotas</Link></p>
      <SettleControls events={view} />
      <p className="mt-6"><Link href="/admin" className="underline">Volver a administración</Link></p>
    </main>
  );
}
