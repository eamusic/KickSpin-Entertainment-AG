import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getMyTickets } from "@/modules/bets/bets.service";
import { formatMoney } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const ESTADO: Record<string, string> = { open: "Abierta", won: "Ganada", lost: "Perdida", void: "Anulada" };
const TONE: Record<string, string> = { won: "text-esmeralda", lost: "text-red-400", open: "text-ambar", void: "text-slate-400" };

export default async function MisApuestasPage() {
  const { user } = await requireUser();
  const tickets = await getMyTickets(user.id, 50);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Mis apuestas</h1>
      {tickets.length === 0 ? (
        <p className="text-sm text-slate-400">
          Aún no has apostado. <Link href="/" className="underline">Ver partidos</Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {tickets.map((t) => (
            <li key={t.id} className="rounded-xl border bg-pizarra p-3 text-sm">
              <p className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="font-display font-bold">
                  {t.type === "single" ? "Simple" : `Combinada de ${t.legs.length}`}
                </span>
                <span className={"font-semibold " + (TONE[t.status] ?? "")}>{ESTADO[t.status] ?? t.status}</span>
              </p>
              <ul className="my-2 flex flex-col gap-1">
                {t.legs.map((l, i) => (
                  <li key={i} className="flex flex-wrap justify-between gap-2">
                    <span>
                      {l.outcome === "Draw" ? "Empate" : l.outcome}
                      <span className="text-slate-400"> · {l.homeTeam} vs {l.awayTeam}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      <span className="text-ambar">{(l.oddsMilli / 1000).toFixed(2)}</span>
                      <span className={"ml-2 text-xs " + (TONE[l.status] ?? "")}>{ESTADO[l.status] ?? l.status}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                <span>Apuesta <strong className="font-mono">{formatMoney(t.stake)}</strong></span>
                <span>Cuota <strong className="font-mono text-ambar">{(t.totalOddsMilli / 1000).toFixed(2)}</strong></span>
                <span>Pago posible <strong className="font-mono">{formatMoney(t.potentialPayout)}</strong></span>
                {t.status !== "open" && <span>Cobrado <strong className="font-mono">{formatMoney(t.payout)}</strong></span>}
                <span className="text-slate-400">{fmtDate(t.createdAt)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
