"use client";
import { useState } from "react";
import { formatMoney } from "@/lib/money";

type Game = "tragamonedas" | "ruleta" | "dados" | "crash";
const TABS: { id: Game; label: string; icon: string }[] = [
  { id: "tragamonedas", label: "Tragamonedas", icon: "🎰" },
  { id: "ruleta", label: "Ruleta", icon: "🎡" },
  { id: "dados", label: "Dados", icon: "🎲" },
  { id: "crash", label: "Crash", icon: "🚀" },
];
const EMOJI: Record<string, string> = { cereza: "🍒", limon: "🍋", campana: "🔔", bar: "🟫", siete: "7️⃣", diamante: "💎" };
const RULETA_OPTS = [
  { v: "rojo", l: "Rojo (x2)" }, { v: "negro", l: "Negro (x2)" },
  { v: "par", l: "Par (x2)" }, { v: "impar", l: "Impar (x2)" },
  { v: "bajo", l: "1–18 (x2)" }, { v: "alto", l: "19–36 (x2)" },
  { v: "docena1", l: "1ª docena (x3)" }, { v: "docena2", l: "2ª docena (x3)" }, { v: "docena3", l: "3ª docena (x3)" },
  { v: "pleno", l: "Pleno (x36)" },
];

export function CasinoGames({ initialBalance, currency }: { initialBalance: number; currency: string }) {
  const [game, setGame] = useState<Game>("tragamonedas");
  const [euros, setEuros] = useState("10");
  const [balance, setBalance] = useState(initialBalance);
  const [ruletaOpt, setRuletaOpt] = useState("rojo");
  const [pleno, setPleno] = useState("7");
  const [chance, setChance] = useState("50");
  const [target, setTarget] = useState("2");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<any>(null);

  async function play() {
    setBusy(true); setError(null);
    let params: unknown = {};
    if (game === "ruleta") {
      params = { bet: ruletaOpt === "pleno" ? { type: "pleno", number: Number(pleno) }
        : ruletaOpt.startsWith("docena") ? { type: "docena", index: Number(ruletaOpt.slice(6)) }
        : { type: ruletaOpt } };
    }
    if (game === "dados") params = { chance: Number(chance) };
    if (game === "crash") params = { target: Number(target) };
    try {
      const res = await fetch("/api/casino/play", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, amount: Math.round(Number(euros) * 100), params }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Error"); return; }
      setBalance(data.balance); setLast(data.round);
    } catch { setError("No se pudo conectar"); }
    finally { setBusy(false); }
  }

  const r = last?.game === game ? last : null;
  const input = "w-full min-w-0 rounded border border-slate-600 bg-slate-900 px-3 py-2";
  return (
    <div className="min-w-0">
      <p className="mb-3 text-xl">Saldo: <b>{formatMoney(balance, currency)}</b></p>
      <div className="mb-4 flex gap-2 overflow-x-auto overscroll-x-contain pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => { setGame(t.id); setError(null); }}
            className={`shrink-0 rounded px-3 py-2 text-sm ${game === t.id ? "bg-emerald-600 text-white" : "bg-slate-800"}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block min-w-0 text-sm">Apuesta ({currency})
          <input className={input} inputMode="decimal" value={euros} onChange={(e) => setEuros(e.target.value)} />
        </label>
        {game === "ruleta" && (
          <label className="block min-w-0 text-sm">Apuesta a
            <select className={input} value={ruletaOpt} onChange={(e) => setRuletaOpt(e.target.value)}>
              {RULETA_OPTS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
          </label>
        )}
        {game === "ruleta" && ruletaOpt === "pleno" && (
          <label className="block min-w-0 text-sm">Número (0–36)
            <input className={input} inputMode="numeric" value={pleno} onChange={(e) => setPleno(e.target.value)} />
          </label>
        )}
        {game === "dados" && (
          <label className="block min-w-0 text-sm">Probabilidad de ganar (%) — paga x{(97 / (Number(chance) || 1)).toFixed(2)}
            <input className={input} inputMode="decimal" value={chance} onChange={(e) => setChance(e.target.value)} />
          </label>
        )}
        {game === "crash" && (
          <label className="block min-w-0 text-sm">Retirada automática en x
            <input className={input} inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
        )}
      </div>

      <button onClick={play} disabled={busy}
        className="mt-4 w-full rounded bg-emerald-600 px-4 py-3 font-semibold text-white disabled:opacity-50 sm:w-auto">
        {busy ? "Jugando…" : "Jugar"}
      </button>
      {error && <p className="mt-3 text-red-400" role="alert">{error}</p>}

      {r && (
        <div className="mt-4 rounded border border-slate-700 bg-slate-900 p-4">
          {game === "tragamonedas" && <p className="text-4xl">{r.result.reels.map((s: string) => EMOJI[s]).join(" ")}</p>}
          {game === "ruleta" && <p className="text-3xl">Salió <b>{r.result.number}</b> ({r.result.color})</p>}
          {game === "dados" && <p className="text-3xl">Tirada: <b>{r.result.roll.toFixed(2)}</b> (ganas si &lt; {r.result.chance})</p>}
          {game === "crash" && <p className="text-3xl">Se estrelló en <b>x{r.result.crashPoint.toFixed(2)}</b></p>}
          <p className={`mt-2 text-lg ${r.win > 0 ? "text-emerald-400" : "text-slate-400"}`}>
            {r.win > 0 ? `¡Ganaste ${formatMoney(r.win, currency)}!` : "Sin premio esta vez"}
          </p>
        </div>
      )}
    </div>
  );
}
