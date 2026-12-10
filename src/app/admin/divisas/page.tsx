import { requireAdmin } from "@/modules/accounts/session";
import { fmtDate } from "@/lib/dates";
import { getFxInfo, getRateRows } from "@/modules/wallet/fx.service";
import { FxRatesForm } from "@/components/FxRatesForm";

export default async function DivisasPage() {
  await requireAdmin();
  const [rows, info] = await Promise.all([getRateRows(), getFxInfo()]);
  const by = Object.fromEntries(rows.map((r) => [r.currency, r]));
  const data = (["CHF", "USD"] as const).map((c) => ({
    currency: c,
    value: by[c] ? String(by[c].perEurPpm / 1_000_000).replace(".", ",") : "",
    updatedAt: by[c] ? fmtDate(by[c].updatedAt) : null,
  }));

  return (
    <div className="min-w-0">
      <h1 className="mb-2 text-2xl font-bold">Divisas</h1>
      <p className="mb-4 text-sm text-slate-400">
        Tasas de cambio fijas: unidades de cada moneda por 1 euro. Hasta que se configuren, los usuarios no pueden cambiar.
        El margen aplicado a los usuarios es del {info.marginPercent.toLocaleString("es-ES")} % (variable <code>FX_MARGIN_PERCENT</code>).
        Cada cambio de tasa queda en la auditoría.
      </p>
      <FxRatesForm rows={data} />
    </div>
  );
}
