import { requireAdmin } from "@/modules/accounts/session";
import { formatMoney } from "@/lib/money";
import { isDemo } from "@/modules/demo/demo";
import { testMovementsEnabled } from "@/modules/wallet/wallet.service";
import { mockCasinoEnabled } from "@/modules/casino/mock-provider";

const env = (k: string, d: string) => process.env[k] || d;
const yn = (b: boolean) => (b ? "Activo" : "Apagado");

export default async function ConfiguracionPage() {
  await requireAdmin();

  const values: [string, string][] = [
    ["Modo demo", yn(isDemo())],
    ["Dinero de prueba", yn(testMovementsEnabled())],
    ["Casino simulado", yn(mockCasinoEnabled())],
    ["Margen de la casa en cuotas", `${env("ODDS_MARGIN_PERCENT", "5")} %`],
    ["Refresco mínimo de cuotas", `${env("ODDS_REFRESH_MINUTES", "360")} min`],
    ["Antigüedad máxima de cuotas para apostar", `${env("ODDS_MAX_AGE_HOURS", "12")} h`],
    ["Límite diario máximo de la plataforma", formatMoney(Number(env("DAILY_STAKE_LIMIT_MAX", "500000")))],
    ["Espera para subir un límite", `${env("LIMIT_COOLING_HOURS", "24")} h`],
    ["Primer depósito para activar la cuenta", `${env("ACTIVATION_MIN_EUR", "500")} €`],
    ["Retiro máximo", `${env("WITHDRAWAL_MAX_EUR", "600000")} €`],
    ["Margen del cambio de moneda", `${env("FX_MARGIN_PERCENT", "2")} %`],
    ["Exigir correo verificado para entrar", process.env.REQUIRE_EMAIL_VERIFICATION === "true" ? "Sí" : "No"],
    ["Proveedor de correo", env("MAIL_PROVIDER", "log")],
  ];

  const hasSmtp = !!(process.env.MAIL_HOST || process.env.SMTP_HOST) && !!process.env.SMTP_USER && !!process.env.SMTP_PASS;
  const secrets: [string, boolean][] = [
    ["Clave de The Odds API", !!process.env.ODDS_API_KEY],
    ["Servidor de correo (SMTP)", hasSmtp],
    ["Secreto de autenticación", !!process.env.BETTER_AUTH_SECRET],
  ];

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Configuración</h1>
      <p className="mb-4 text-sm text-slate-400">
        Valores vigentes, en solo lectura. Se cambian en el archivo <code>.env</code> y se reinicia el servidor. Los límites de cada apuesta (€1 a €2.000) están fijados en el código.
      </p>

      <div className="mb-6 overflow-hidden rounded-xl border bg-pizarra">
        <table className="w-full text-left text-sm">
          <tbody>
            {values.map(([k, v]) => (
              <tr key={k} className="border-b last:border-b-0">
                <td className="p-2 text-slate-400">{k}</td>
                <td className="p-2 font-mono">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-2 font-semibold">Claves y servicios</h2>
      <div className="overflow-hidden rounded-xl border bg-pizarra">
        <table className="w-full text-left text-sm">
          <tbody>
            {secrets.map(([k, ok]) => (
              <tr key={k} className="border-b last:border-b-0">
                <td className="p-2 text-slate-400">{k}</td>
                <td className={"p-2 " + (ok ? "text-esmeralda" : "text-ambar")}>{ok ? "Configurada" : "Falta"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">Nunca se muestran los valores de las claves.</p>
    </div>
  );
}
