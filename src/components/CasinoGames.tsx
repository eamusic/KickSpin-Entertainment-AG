"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import {
  MAX_BET,
  MIN_BET,
  ROULETTE_RED as RED,
  SLOT_BET_STEP,
  SLOT_PAYS,
  SLOT_RTP,
  SLOT_SYMBOLS,
  type GameInfo,
  type SlotLineWin,
} from "@/modules/casino/games/catalog";
import { GameArt, SlotSymbol } from "./casino/GameArt";
import { SlotMachine, type SlotHandle } from "./casino/SlotMachine";

// Resultado tal como lo devuelve /api/casino/play (los campos dependen del juego)
type RoundResult = {
  grid?: string[][];
  wins?: SlotLineWin[];
  multiplier?: number;
  number?: number;
  color?: string;
  roll?: number;
  chance?: number;
  crashPoint?: number;
  target?: number;
  win?: boolean;
};
type Round = { roundId?: string; game: string; bet: number; win: number; result: RoundResult };

const RULETA_OPTS = [
  { v: "rojo", l: "Rojo", pay: "x2", cls: "bg-red-600 text-white" },
  { v: "negro", l: "Negro", pay: "x2", cls: "bg-slate-950 text-white" },
  { v: "par", l: "Par", pay: "x2" },
  { v: "impar", l: "Impar", pay: "x2" },
  { v: "bajo", l: "1–18", pay: "x2" },
  { v: "alto", l: "19–36", pay: "x2" },
  { v: "docena1", l: "1ª docena", pay: "x3" },
  { v: "docena2", l: "2ª docena", pay: "x3" },
  { v: "docena3", l: "3ª docena", pay: "x3" },
  { v: "pleno", l: "Pleno", pay: "x36" },
];

const CHIPS = [1, 5, 10, 25, 100];
// Apuestas totales de la tragamonedas (20 líneas: múltiplos de 0,20)
const SLOT_STAKES = [0.2, 0.4, 1, 2, 4, 10, 20, 40, 100];

function rouletteColor(n: number) {
  return n === 0 ? "bg-esmeralda text-noche" : RED.has(n) ? "bg-red-600 text-white" : "bg-slate-950 text-white";
}

export function GamePanel({
  info,
  loggedIn,
  balance,
  currency,
  onBalance,
}: {
  info: GameInfo;
  loggedIn: boolean;
  balance: number;
  currency: string;
  onBalance: (b: number) => void;
}) {
  const game = info.id;
  const [euros, setEuros] = useState(info.id === "tragamonedas" ? "1" : "5");
  const [ruletaOpt, setRuletaOpt] = useState("rojo");
  const [pleno, setPleno] = useState(7);
  const [chance, setChance] = useState(50);
  const [target, setTarget] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<Round | null>(null);
  const [history, setHistory] = useState<Round[]>([]);
  const [pending, setPending] = useState(0); // apuesta ya descontada en pantalla mientras giran los rodillos
  const slot = useRef<SlotHandle>(null);
  // Sesión en esta mesa: tiempo jugado y neto (premios − apuestas), siempre a la vista
  const [session, setSession] = useState({ start: 0, net: 0, rounds: 0 });
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (!session.start) return;
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, [session.start]);
  const isSlot = game === "tragamonedas";

  const amount = Math.round(Number(euros.replace(",", ".")) * 100);
  const amountOk =
    Number.isFinite(amount) && amount >= MIN_BET && amount <= MAX_BET && (!isSlot || amount % SLOT_BET_STEP === 0);

  async function play() {
    if (busy) return;
    setBusy(true);
    setError(null);
    if (isSlot) {
      slot.current?.spin();
      setPending(amount);
    }
    let params: unknown = {};
    if (game === "ruleta") {
      params = {
        bet:
          ruletaOpt === "pleno"
            ? { type: "pleno", number: pleno }
            : ruletaOpt.startsWith("docena")
              ? { type: "docena", index: Number(ruletaOpt.slice(6)) }
              : { type: ruletaOpt },
      };
    }
    if (game === "dados") params = { chance };
    if (game === "crash") params = { target: Number(target.replace(",", ".")) };
    try {
      const res = await fetch("/api/casino/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, amount, params }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (isSlot) await slot.current?.cancel();
        setError(data.error ?? "No se pudo jugar la ronda");
        return;
      }
      // El saldo y el resultado se muestran cuando paran los rodillos, no antes
      if (isSlot) {
        await slot.current?.stop({
          grid: data.round.result.grid,
          wins: data.round.result.wins ?? [],
          win: data.round.win,
          bet: data.round.bet,
        });
      }
      onBalance(data.balance);
      setSession((s) => ({
        start: s.start || Date.now() - 3000,
        net: s.net + data.round.win - data.round.bet,
        rounds: s.rounds + 1,
      }));
      setClock(Date.now());
      setLast(data.round);
      setHistory((h) => [data.round, ...h].slice(0, 12));
    } catch {
      if (isSlot) await slot.current?.cancel();
      // La ronda pudo registrarse aunque se perdiera la respuesta: se vuelve a leer el saldo real
      const w = await fetch("/api/wallet")
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (w && typeof w.balance === "number") onBalance(w.balance);
      setError("No se pudo conectar. Revisa tu historial antes de volver a jugar.");
    } finally {
      setPending(0);
      setBusy(false);
    }
  }

  // Barra espaciadora para girar (fuera de los campos de texto)
  const playRef = useRef(play);
  useEffect(() => {
    playRef.current = play;
  });
  const canPlay = loggedIn && amountOk && !busy;
  useEffect(() => {
    if (!isSlot || !canPlay) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.code !== "Space" || e.repeat || t?.closest("input, textarea, select, button, a")) return;
      e.preventDefault();
      void playRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSlot, canPlay]);

  // Combinaciones premiadas en la última ronda, para resaltarlas en la tabla
  const paid = new Set(isSlot && !busy && last ? (last.result.wins ?? []).map((w) => `${w.symbol}-${w.count}`) : []);
  const slotIdx = SLOT_STAKES.findIndex((v) => Math.round(v * 100) === amount);
  const setSlotStake = (i: number) => setEuros(String(SLOT_STAKES[Math.max(0, Math.min(SLOT_STAKES.length - 1, i))]));
  const elapsed = session.start ? Math.max(0, Math.floor((clock - session.start) / 1000)) : 0;

  const step = (delta: number) => {
    const cur = Number(euros.replace(",", ".")) || 0;
    const next = Math.min(MAX_BET / 100, Math.max(MIN_BET / 100, cur + delta));
    setEuros(String(next));
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      {/* Mesa: resultado */}
      <div className="relative min-h-[300px] overflow-hidden rounded-2xl border bg-noche">
        <GameArt game={game} className="absolute inset-0 h-full w-full opacity-25" />
        <div className="relative flex h-full min-h-[300px] flex-col items-center justify-center gap-4 p-3 text-center sm:p-6">
          {isSlot && (
            <SlotMachine
              ref={slot}
              currency={currency}
              loggedIn={loggedIn}
              balance={balance - pending}
              stake={amountOk ? amount : 0}
              onStakeDown={() => setSlotStake(slotIdx < 0 ? 0 : slotIdx - 1)}
              onStakeUp={() => setSlotStake(slotIdx < 0 ? 2 : slotIdx + 1)}
              canDown={slotIdx !== 0}
              canUp={slotIdx !== SLOT_STAKES.length - 1}
              onSpin={() => void play()}
              spinDisabled={busy || !amountOk}
              busy={busy}
            />
          )}

          {!last && !isSlot && (
            <>
              <p className="font-display text-2xl font-extrabold">{info.name}</p>
              <p className="max-w-sm text-sm text-slate-300">{info.tagline}</p>
            </>
          )}

          {last && game === "ruleta" && (
            <div className="flex flex-col items-center gap-2">
              <div
                className={
                  "flex h-28 w-28 items-center justify-center rounded-full border-[6px] border-ambar font-mono text-5xl font-extrabold shadow-2xl " +
                  rouletteColor(last.result.number ?? 0)
                }
              >
                {last.result.number}
              </div>
              <p className="text-sm capitalize text-slate-300">{last.result.color}</p>
            </div>
          )}

          {last && game === "dados" && (
            <div className="w-full max-w-md">
              <p className="mb-3 font-mono text-5xl font-extrabold">{Number(last.result.roll).toFixed(2)}</p>
              <div className="relative h-4 w-full overflow-hidden rounded-full bg-red-500/30">
                <div className="absolute inset-y-0 left-0 bg-esmeralda/70" style={{ width: `${last.result.chance ?? 0}%` }} />
                <div
                  className="absolute -top-1 h-6 w-1.5 -translate-x-1/2 rounded bg-white shadow"
                  style={{ left: `${Math.min(100, Math.max(0, last.result.roll ?? 0))}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">Ganas si sale menos de {last.result.chance}</p>
            </div>
          )}

          {last && game === "crash" && (
            <div>
              <p className={"font-mono text-6xl font-extrabold " + (last.result.win ? "text-esmeralda" : "text-rose-500")}>
                x{Number(last.result.crashPoint).toFixed(2)}
              </p>
              <p className="mt-2 text-sm text-slate-300">
                {last.result.win
                  ? `Retiraste en x${Number(last.result.target).toFixed(2)} antes de la explosión`
                  : `Explotó antes de tu retirada en x${Number(last.result.target).toFixed(2)}`}
              </p>
            </div>
          )}

          {last && !isSlot && (
            <p
              className={
                "rounded-full px-4 py-1.5 font-display text-lg font-extrabold " +
                (last.win > 0 ? "bg-esmeralda text-noche" : "bg-slate-800 text-slate-300")
              }
            >
              {last.win > 0 ? `¡Ganas ${formatMoney(last.win, currency)}!` : "Sin premio esta vez"}
            </p>
          )}
        </div>

        {history.length > 0 && (
          <div className="relative flex gap-1.5 overflow-x-auto border-t border-slate-800 bg-noche/80 px-3 py-2">
            {history.map((h, i) => (
              <span
                key={h.roundId ?? i}
                title={h.roundId ? `Ronda ${h.roundId}` : undefined}
                className={
                  "shrink-0 rounded-md px-2 py-0.5 font-mono text-xs " +
                  (h.win > h.bet ? "bg-esmeralda/15 text-esmeralda" : "bg-slate-800 text-slate-400")
                }
              >
                {game === "ruleta"
                  ? h.result.number
                  : game === "dados"
                    ? Number(h.result.roll).toFixed(1)
                    : game === "crash"
                      ? `x${Number(h.result.crashPoint).toFixed(2)}`
                      : h.win > h.bet
                        ? `+${((h.win - h.bet) / 100).toFixed(2)}`
                        : h.win === h.bet
                          ? "±0"
                          : `−${(h.bet / 100).toFixed(2)}`}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Controles */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-pizarra p-4">
        {!isSlot && (
        <>
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Saldo</span>
          <span className="font-mono font-bold text-esmeralda">{loggedIn ? formatMoney(balance - pending, currency) : "—"}</span>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-400">Apuesta ({currency})</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => step(-1)} className="h-10 w-10 rounded-lg border border-slate-700 text-lg hover:border-esmeralda" aria-label="Bajar apuesta">
              −
            </button>
            <input
              value={euros}
              onChange={(e) => setEuros(e.target.value)}
              inputMode="decimal"
              aria-label="Importe de la apuesta"
              className="h-10 min-w-0 flex-1 rounded-lg border border-slate-700 text-center font-mono text-lg font-bold"
            />
            <button type="button" onClick={() => step(1)} className="h-10 w-10 rounded-lg border border-slate-700 text-lg hover:border-esmeralda" aria-label="Subir apuesta">
              +
            </button>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setEuros(String(c))}
                className={
                  "rounded-full border py-1 font-mono text-xs font-bold " +
                  (euros === String(c) ? "border-ambar bg-ambar text-noche" : "border-slate-700 hover:border-ambar")
                }
              >
                {c}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Entre {MIN_BET / 100} y {MAX_BET / 100} {currency} por ronda.
          </p>
        </div>
        </>
        )}

        {game === "ruleta" && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-400">Apuesta a</p>
            <div className="grid grid-cols-2 gap-1.5">
              {RULETA_OPTS.map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setRuletaOpt(o.v)}
                  className={
                    "flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-semibold " +
                    (ruletaOpt === o.v ? "border-esmeralda ring-1 ring-esmeralda " : "border-slate-700 ") +
                    (o.cls ?? "bg-noche")
                  }
                >
                  <span>{o.l}</span>
                  <span className="font-mono opacity-70">{o.pay}</span>
                </button>
              ))}
            </div>
            {ruletaOpt === "pleno" && (
              <div className="mt-2 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-0.5">
                {Array.from({ length: 37 }, (_, n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPleno(n)}
                    className={
                      "aspect-square rounded font-mono text-[10px] font-bold " +
                      rouletteColor(n) +
                      (pleno === n ? " ring-2 ring-ambar" : " opacity-80 hover:opacity-100") +
                      (n === 0 ? " col-span-1" : "")
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {game === "dados" && (
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-400">
              <span>Probabilidad de ganar</span>
              <span className="font-mono text-white">{chance}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={95}
              value={chance}
              onChange={(e) => setChance(Number(e.target.value))}
              className="w-full accent-esmeralda"
              aria-label="Probabilidad de ganar"
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-slate-500">Pago</span>
              <span className="font-mono font-bold text-ambar">x{(97 / chance).toFixed(2)}</span>
            </div>
          </div>
        )}

        {game === "crash" && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-400">Retirada automática</p>
            <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-noche px-3 focus-within:border-esmeralda">
              <span className="font-mono text-slate-400">x</span>
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                inputMode="decimal"
                aria-label="Multiplicador de retirada"
                className="h-10 min-w-0 flex-1 border-0 bg-transparent p-0 font-mono text-lg font-bold focus:outline-none"
              />
            </label>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {["1.5", "2", "5", "10"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className={"rounded-lg border py-1 font-mono text-xs " + (target === t ? "border-esmeralda text-esmeralda" : "border-slate-700")}
                >
                  x{t}
                </button>
              ))}
            </div>
          </div>
        )}

        {isSlot && (
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-400">
              Pagos por línea con {amountOk ? formatMoney(amount, currency) : "tu apuesta"} · 20 líneas, de izquierda a derecha
            </p>
            <table className="w-full border-separate border-spacing-y-1 text-xs">
              <thead>
                <tr className="text-[10px] text-slate-500">
                  <th className="text-left font-semibold">Símbolo</th>
                  <th className="text-right font-semibold">3×</th>
                  <th className="text-right font-semibold">4×</th>
                  <th className="text-right font-semibold">5×</th>
                </tr>
              </thead>
              <tbody>
                {[...SLOT_SYMBOLS].reverse().map((sym) => (
                  <tr key={sym} className="bg-noche">
                    <td className="rounded-l-lg px-1.5 py-1">
                      <SlotSymbol symbol={sym} className="h-6 w-6" />
                    </td>
                    {SLOT_PAYS[sym].map((m, i) => (
                      <td
                        key={i}
                        title={`x${m} la apuesta por línea`}
                        className={
                          "px-1.5 py-1 text-right font-mono font-bold last:rounded-r-lg " +
                          (paid.has(`${sym}-${i + 3}`) ? "bg-ambar text-noche" : "text-ambar")
                        }
                      >
                        {amountOk ? formatMoney(Math.floor((amount * m) / 20), currency) : `x${m}`}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isSlot ? null : loggedIn ? (
          <button
            type="button"
            onClick={play}
            disabled={busy || !amountOk}
            className="mt-1 h-12 rounded-xl bg-esmeralda font-display text-lg font-extrabold text-noche transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {busy ? "Jugando…" : game === "ruleta" ? "Lanzar bola" : game === "dados" ? "Tirar" : "Despegar"}
          </button>
        ) : (
          <Link href="/login" className="mt-1 flex h-12 items-center justify-center rounded-xl bg-esmeralda font-display text-lg font-extrabold text-noche">
            Entra para jugar
          </Link>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        {loggedIn && (
          <div className="flex items-center justify-between rounded-lg bg-noche px-3 py-2 text-xs" aria-label="Tu sesión en esta mesa">
            <span className="text-slate-400">
              Sesión <span className="font-mono text-slate-200">{String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")}</span>
              {" · "}
              {session.rounds} {session.rounds === 1 ? "ronda" : "rondas"}
            </span>
            <span className={"font-mono font-bold " + (session.net > 0 ? "text-esmeralda" : session.net < 0 ? "text-rose-400" : "text-slate-300")}>
              {session.net > 0 ? "+" : ""}
              {formatMoney(session.net, currency)}
            </span>
          </div>
        )}

        {isSlot && (
          <details className="rounded-lg bg-noche px-3 py-2 text-xs text-slate-400">
            <summary className="cursor-pointer font-semibold text-slate-300">Reglas del juego</summary>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>5 rodillos, 3 filas y 20 líneas fijas. La apuesta total se reparte entre las 20 líneas.</li>
              <li>Paga 3, 4 o 5 símbolos iguales seguidos desde el primer rodillo por la izquierda. Se suman todas las líneas premiadas.</li>
              <li>RTP teórico: {SLOT_RTP.toLocaleString("es-ES")} %. Más o menos una de cada 4 tiradas paga más que la apuesta.</li>
              <li>Si el premio no supera la apuesta, se indica como devolución, no como premio.</li>
              <li>Premio máximo por línea: x1400 la apuesta por línea (cinco diamantes).</li>
              <li>El rodillo que puede completar un siete o un diamante gira un poco más: es solo presentación; el resultado ya estaba decidido.</li>
              <li>El resultado se decide en nuestro servidor antes de la animación. Cada ronda dura al menos 2,5 s.</li>
            </ul>
          </details>
        )}

        <dl className="mt-auto grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-xs">
          <div>
            <dt className="text-slate-500">RTP</dt>
            <dd className="font-mono font-bold">{info.rtp.toFixed(1)} %</dd>
          </div>
          <div>
            <dt className="text-slate-500">Premio máx.</dt>
            <dd className="font-mono font-bold">{info.maxMultiplier}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
