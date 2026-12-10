import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { recordAdminAction } from "../audit/audit.service";
import { BASE_CURRENCY, isCurrency, type Currency } from "./currency";
import { fxRate } from "./fx.schema";
import { runInTransaction, type Tx } from "./wallet.repository";
import { credit, debit, lockUserWallet } from "./wallet.service";

export class FxError extends Error {}

const REQUEST_ID = /^[A-Za-z0-9_-]{8,80}$/;
const MIN_FX_AMOUNT = 100; // 1,00 de la moneda de origen
const MAX_FX_AMOUNT = 100_000_000; // 1.000.000,00
const PPM = BigInt(1000000);

type Rates = Record<Currency, bigint | null>;

function ratesFrom(rows: { currency: string; perEurPpm: number }[]): Rates {
  const out: Rates = { EUR: PPM, CHF: null, USD: null };
  for (const r of rows) if (isCurrency(r.currency) && r.currency !== BASE_CURRENCY) out[r.currency] = BigInt(r.perEurPpm);
  return out;
}

export async function getRates() {
  return ratesFrom(await db.select().from(fxRate));
}

export async function getRateRows() {
  return db.select().from(fxRate);
}

// Margen de la casa en puntos básicos (2 % = 200). Valores raros vuelven al 2 %.
function marginBps() {
  const p = Number(process.env.FX_MARGIN_PERCENT ?? "2");
  return Number.isFinite(p) && p >= 0 && p <= 20 ? Math.round(p * 100) : 200;
}

export async function getFxInfo() {
  const rates = await getRates();
  return { available: Boolean(rates.CHF || rates.USD), marginPercent: marginBps() / 100 };
}

// Importe que recibe el usuario, en centavos de la moneda de destino. Redondea hacia abajo.
function convert(amount: number, from: Currency, to: Currency, rates: Rates, bps: number) {
  const pf = rates[from];
  const pt = rates[to];
  if (!pf || !pt) throw new FxError("El cambio entre estas monedas no está disponible todavía");
  return Number((BigInt(amount) * pt * BigInt(10_000 - bps)) / (pf * BigInt(10000)));
}

function parsePair(fromRaw: unknown, toRaw: unknown) {
  if (!isCurrency(fromRaw) || !isCurrency(toRaw)) throw new FxError("Moneda inválida");
  if (fromRaw === toRaw) throw new FxError("Elige dos monedas distintas");
  return { from: fromRaw, to: toRaw };
}

function checkAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < MIN_FX_AMOUNT || amount > MAX_FX_AMOUNT) {
    throw new FxError("El importe debe estar entre 1,00 y 1.000.000,00 de la moneda de origen");
  }
}

export async function quote(fromRaw: unknown, toRaw: unknown, amountRaw: unknown) {
  const { from, to } = parsePair(fromRaw, toRaw);
  const amount = Number(amountRaw);
  checkAmount(amount);
  const rates = await getRates();
  const received = convert(amount, from, to, rates, marginBps());
  if (received < 1) throw new FxError("El importe es demasiado pequeño para cambiar");
  return { from, to, amount, received, marginPercent: marginBps() / 100 };
}

type ExchangeInput = { requestId: unknown; from: unknown; to: unknown; amount: unknown; minReceive: unknown };

export async function exchange(userId: string, input: ExchangeInput) {
  const requestId = String(input.requestId ?? "");
  if (!REQUEST_ID.test(requestId)) throw new FxError("Identificador de envío inválido");
  const { from, to } = parsePair(input.from, input.to);
  const amount = Number(input.amount);
  checkAmount(amount);
  const minReceive = input.minReceive == null ? null : Number(input.minReceive);
  if (minReceive != null && !Number.isSafeInteger(minReceive)) throw new FxError("Importe mínimo a recibir inválido");

  return runInTransaction(async (tx) => {
    // Orden fijo de bloqueo (alfabético): evita bloqueos cruzados entre cambios simultáneos
    for (const c of [from, to].sort()) await lockUserWallet(tx, userId, c);

    const rates = await ratesFrom(await tx.select().from(fxRate));
    const bps = marginBps();
    const received = convert(amount, from, to, rates, bps);
    if (received < 1) throw new FxError("El importe es demasiado pequeño para cambiar");
    if (minReceive != null && received < minReceive) {
      throw new FxError("La tasa ha cambiado. Revisa el importe a recibir y confirma de nuevo.");
    }

    const meta = { requestId, from, to, sent: amount, received, marginBps: bps };
    const out = await debit({
      userId, type: "fx_out", amount, currency: from, reference: `fx:${requestId}:out`, meta, tx,
    });
    if (out.duplicated) {
      const prev = out.entry.meta as { received?: number } | null;
      return { duplicated: true, from, to, sent: amount, received: prev?.received ?? received };
    }
    await credit({
      userId, type: "fx_in", amount: received, currency: to, reference: `fx:${requestId}:in`, meta, tx,
    });
    return { duplicated: false, from, to, sent: amount, received };
  });
}

// Solo el administrador. value = unidades de la moneda por 1 EUR (por ejemplo 0,93).
export async function setRate(adminId: string, currency: unknown, valueRaw: unknown) {
  if (!isCurrency(currency) || currency === BASE_CURRENCY) throw new FxError("Moneda inválida");
  const value = Number(String(valueRaw ?? "").replace(",", "."));
  if (!Number.isFinite(value) || value < 0.1 || value > 10) {
    throw new FxError("La tasa debe estar entre 0,1 y 10 unidades por euro");
  }
  const perEurPpm = Math.round(value * 1_000_000);

  await runInTransaction(async (tx: Tx) => {
    const [prev] = await tx.select().from(fxRate).where(eq(fxRate.currency, currency));
    await tx
      .insert(fxRate)
      .values({ currency, perEurPpm, updatedBy: adminId })
      .onConflictDoUpdate({ target: fxRate.currency, set: { perEurPpm, updatedBy: adminId, updatedAt: new Date() } });
    await recordAdminAction(tx, {
      actor: adminId,
      action: "fx_rate_set",
      targetId: currency,
      details: { from: prev?.perEurPpm ?? null, to: perEurPpm },
    });
  });
}
