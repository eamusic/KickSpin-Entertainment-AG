"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/money";
import { MAX_BET, MIN_BET, ROULETTE_RED as RED, type GameInfo } from "@/modules/casino/games/catalog";
import { GameArt, SlotSymbol } from "./casino/GameArt";

// Resultado tal como lo devuelve /api/casino/play (los campos dependen del juego)
type RoundResult = {
  reels?: string[];
  number?: number;
  color?: string;
  roll?: number;
  chance?: number;
  crashPoint?: number;
  target?: number;
  win?: boolean;
};
type Round = { game: string; bet: number; win: number; result: RoundResult };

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
  const [euros, setEuros] = useState("5");
  const [ruletaOpt, setRuletaOpt] = useState("rojo");
  const [pleno, setPleno] = useState(7);
  const [chance, setChance] = useState(50);
  const [target, setTarget] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<Round | null>(null);
  const [history, setHistory] = useState<Round[]>([]);

  const amount = Math.round(Number(euros.replace(",", ".")) * 100);
  const amountOk = Number.isFinite(amount) && amount >= MIN_BET && amount <= MAX_BET;

  async function play() {
    setBusy(true);
    setError(null);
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
        setError(data.error ?? "No se pudo jugar la ronda");
        return;
      }
      onBalance(data.balance);
      setLast(data.round);
      setHistory((h) => [data.round, ...h].slice(0, 12));
    } catch {
      setError("No se pudo conectar");
    } finally {
      setBusy(false);
    }
  }

  const step = (delta: number) => {
    const cur = Number(euros.replace(",", ".")) || 0;
    const next = Math.min(MAX_BET / 100, Math.max(MIN_BET / 100, cur + delta));
    setEuros(String(next));
  };

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      {/* Mesa: resultado */}
      <div className="relative min-h-[300px] overflow-hidden rounded-2xl border bg-noche">
        <GameArt game={game} className="absolute inset-0 h-full w-full opacity-25" />
        <div className="relative flex h-full min-h-[300px] flex-col items-center justify-center gap-4 p-6 text-center">
          {!last && (
            <>
              <p className="font-display text-2xl font-extrabold">{info.name}</p>
              <p className="max-w-sm text-sm text-slate-300">{info.tagline}</p>
            </>
          )}

          {last && game === "tragamonedas" && (
            <div className="flex gap-3 rounded-2xl border-4 border-ambar/80 bg-pizarra p-3 shadow-2xl">
              {(last.result.reels ?? []).map((s, i) => (
                <div key={i} className="flex h-24 w-20 items-center justify-center rounded-xl bg-slate-50 sm:h-28 sm:w-24">
                  <SlotSymbol symbol={s} className="h-16 w-16 sm:h-20 sm:w-20" />
                </div>
              ))}
            </div>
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

          {last && (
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
                key={i}
                className={
                  "shrink-0 rounded-md px-2 py-0.5 font-mono text-xs " +
                  (h.win > 0 ? "bg-esmeralda/15 text-esmeralda" : "bg-slate-800 text-slate-400")
                }
              >
                {game === "ruleta"
                  ? h.result.number
                  : game === "dados"
                    ? Number(h.result.roll).toFixed(1)
                    : game === "crash"
                      ? `x${Number(h.result.crashPoint).toFixed(2)}`
                      : h.win > 0
                        ? `+${(h.win / 100).toFixed(0)}`
                        : "—"}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Controles */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-pizarra p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Saldo</span>
          <span className="font-mono font-bold text-esmeralda">{loggedIn ? formatMoney(balance, currency) : "—"}</span>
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

        {loggedIn ? (
          <button
            type="button"
            onClick={play}
            disabled={busy || !amountOk}
            className="mt-1 h-12 rounded-xl bg-esmeralda font-display text-lg font-extrabold text-noche transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {busy ? "Jugando…" : game === "tragamonedas" ? "Girar" : game === "ruleta" ? "Lanzar bola" : game === "dados" ? "Tirar" : "Despegar"}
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
