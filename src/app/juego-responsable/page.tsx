import Link from "next/link";
import { requireUser } from "@/modules/accounts/session";
import { getPlayerState } from "@/modules/responsible/responsible.service";
import { formatMoney } from "@/lib/money";
import { ResponsibleForm } from "@/components/ResponsibleForm";

export default async function JuegoResponsablePage() {
  const { user } = await requireUser();
  const s = await getPlayerState(user.id);
  const restante = Math.max(0, s.effectiveLimit - s.usedLast24h);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Juego responsable</h1>

      {s.excludedUntil && (
        <p className="mb-4 rounded-xl border border-red-400 p-3 text-sm text-red-400">
          Tu cuenta está autoexcluida{" "}
          {s.excludedUntil.getFullYear() >= 9000
            ? "de forma permanente."
            : `hasta ${s.excludedUntil.toLocaleString("es-ES")}.`}
        </p>
      )}

      <section className="mb-6 rounded-xl border bg-pizarra p-4 text-sm">
        <p>Límite diario vigente: <strong className="font-mono">{formatMoney(s.effectiveLimit)}</strong></p>
        <p>Apostado en las últimas 24 h: <strong className="font-mono">{formatMoney(s.usedLast24h)}</strong></p>
        <p>Disponible hoy: <strong className="font-mono text-esmeralda">{formatMoney(restante)}</strong></p>
        {s.pendingLimit != null && s.pendingAppliesAt && (
          <p className="mt-2 text-ambar">
            Aumento pendiente a {formatMoney(s.pendingLimit)} desde {s.pendingAppliesAt.toLocaleString("es-ES")}.
          </p>
        )}
      </section>

      <ResponsibleForm currentEuros={Math.round(s.effectiveLimit / 100)} />

      <p className="mt-6 text-xs text-slate-400">
        Si sientes que el juego te está afectando, busca ayuda profesional o habla con alguien de confianza.
      </p>
      <p className="mt-4"><Link href="/panel" className="underline">Volver al panel</Link></p>
    </main>
  );
}
