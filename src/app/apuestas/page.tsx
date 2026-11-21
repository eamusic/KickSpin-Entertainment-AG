import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getMyTickets } from "@/modules/bets/bets.service";
import { formatMoney } from "@/lib/money";

const ESTADO: Record<string, string> = {
  open: "Abierta",
  won: "Ganada",
  lost: "Perdida",
  void: "Anulada",
};

export default async function ApuestasPage() {
  const { user } = await requireUser();
  const tickets = await getMyTickets(user.id);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Mis apuestas</h1>
      {tickets.length === 0 ? (
        <p className="text-sm text-slate-400">Aún no has apostado.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {tickets.map((t) => (
            <li key={t.id} className="rounded-xl border bg-pizarra p-3 text-sm">
              <p className="font-semibold">
                {t.type === "single" ? "Simple" : `Combinada de ${t.legs.length}`} · {ESTADO[t.status]}
              </p>
              <ul className="my-1">
                {t.legs.map((l, i) => (
                  <li key={i}>
                    {l.outcome === "Draw" ? "Empate" : l.outcome} ({l.homeTeam} vs {l.awayTeam}) @{" "}
                    {(l.oddsMilli / 1000).toFixed(2)} · {ESTADO[l.status]}
                  </li>
                ))}
              </ul>
              <p>
                Apuesta {formatMoney(t.stake)} · Cuota {(t.totalOddsMilli / 1000).toFixed(2)} · Pago posible{" "}
                {formatMoney(t.potentialPayout)}
              </p>
              <p className="text-xs text-slate-400">{t.createdAt.toLocaleString("es-CO")}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6"><Link href="/deportes" className="underline">Ir a deportes</Link></p>
    </main>
  );
}
