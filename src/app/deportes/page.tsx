import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { listUpcomingWithOdds } from "@/modules/sportsbook/sportsbook.service";

export default async function DeportesPage() {
  await requireUser();
  const events = await listUpcomingWithOdds(30);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Deportes</h1>
      {events.length === 0 ? (
        <p className="text-sm text-gray-600">Aún no hay partidos con cuotas.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((e) => (
            <li key={e.id} className="rounded border p-3">
              <p className="text-xs text-gray-600">
                {e.leagueTitle} · {e.commenceTime.toLocaleString("es-CO")}
              </p>
              <p className="mb-2 font-medium">{e.homeTeam} vs {e.awayTeam}</p>
              <div className="flex flex-wrap gap-2 text-sm">
                {e.outcomes.map((o) => (
                  <span key={o.outcome} className="rounded border px-2 py-1">
                    {o.outcome === "Draw" ? "Empate" : o.outcome}: <strong>{o.odds.toFixed(2)}</strong>
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6"><Link href="/panel" className="underline">Volver al panel</Link></p>
    </main>
  );
}
