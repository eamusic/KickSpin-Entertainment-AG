"use client";

import { useEffect, useMemo, useState } from "react";
import { formatMoney } from "@/lib/money";
import {
  GAME_CATALOG,
  GAME_CATEGORY_LABEL,
  type GameCategory,
  type GameId,
  type GameInfo,
} from "@/modules/casino/games/catalog";
import { GamePanel } from "../CasinoGames";
import { GameArt } from "./GameArt";

type Filter = "todos" | GameCategory;

export function CasinoLobby({
  loggedIn,
  enabled,
  initialBalance,
  currency,
  initialGame,
}: {
  loggedIn: boolean;
  enabled: boolean;
  initialBalance: number;
  currency: string;
  initialGame?: GameId;
}) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<GameInfo | null>(
    () => GAME_CATALOG.find((g) => g.id === initialGame) ?? null,
  );
  const [balance, setBalance] = useState(initialBalance);

  // La dirección refleja el juego abierto (?juego=), para poder compartirla o recargar
  useEffect(() => {
    const url = new URL(window.location.href);
    if (open) url.searchParams.set("juego", open.id);
    else url.searchParams.delete("juego");
    window.history.replaceState(null, "", url);
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = query.trim().toLowerCase();
  const games = useMemo(
    () =>
      GAME_CATALOG.filter(
        (g) => (filter === "todos" || g.category === filter) && (!q || g.name.toLowerCase().includes(q)),
      ),
    [filter, q],
  );
  const hero = GAME_CATALOG[0];
  const categories = (Object.keys(GAME_CATEGORY_LABEL) as GameCategory[]).filter((c) =>
    GAME_CATALOG.some((g) => g.category === c),
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Portada */}
      <section className="relative overflow-hidden rounded-3xl border bg-noche">
        <div className="absolute inset-y-0 right-0 aspect-[4/3] opacity-60 sm:opacity-100">
          <GameArt game={hero.id} className="h-full w-full" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-noche via-noche/90 to-noche/10 sm:via-noche/70" />
        <div className="relative flex min-h-[220px] flex-col justify-center gap-3 p-6 sm:min-h-[260px] sm:p-10">
          <p className="text-[11px] font-bold tracking-[0.3em] text-ambar">CASINO KICKSPIN · JUEGOS PROPIOS</p>
          <h1 className="max-w-md text-3xl font-extrabold sm:text-4xl">{hero.name}</h1>
          <p className="max-w-md text-sm text-slate-300">{hero.tagline}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!enabled}
              onClick={() => setOpen(hero)}
              className="rounded-xl bg-ambar px-6 py-3 font-display font-extrabold text-noche hover:bg-amber-400 disabled:opacity-50"
            >
              Jugar ahora
            </button>
            <span className="rounded-full border border-slate-700 bg-noche/70 px-3 py-1 font-mono text-xs">
              RTP {hero.rtp.toFixed(1)} %
            </span>
          </div>
        </div>
      </section>

      {/* Garantías: lo que nos diferencia */}
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          ["RTP publicado", "Cada juego muestra su retorno medido. Sin letra pequeña."],
          ["Resultado en el servidor", "La aleatoriedad se genera en nuestros servidores, nunca en tu navegador."],
          ["Tú pones los límites", "Límite diario y autoexclusión desde tu panel, al instante."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl border bg-pizarra px-4 py-3">
            <p className="font-display text-sm font-bold text-esmeralda">{t}</p>
            <p className="text-xs text-slate-400">{d}</p>
          </div>
        ))}
      </section>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {(["todos", ...categories] as Filter[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={
                "shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold " +
                (filter === c ? "border-esmeralda bg-esmeralda text-noche" : "border-slate-700 hover:border-slate-500")
              }
            >
              {c === "todos" ? "Todos" : GAME_CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
        <label className="flex w-full items-center gap-2 rounded-full border border-slate-800 bg-pizarra px-4 py-2 focus-within:border-esmeralda sm:w-64">
          <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar juego"
            aria-label="Buscar juego"
            className="w-full border-0 bg-transparent p-0 text-sm focus:outline-none"
          />
        </label>
      </div>

      {/* Juegos */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">Juegos KickSpin</h2>
          <span className="rounded-full bg-pizarra px-2.5 py-0.5 font-mono text-xs text-slate-400">{games.length}</span>
        </div>
        {games.length === 0 ? (
          <p className="rounded-2xl border bg-pizarra p-6 text-center text-sm text-slate-400">Ningún juego coincide.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {games.map((g) => (
              <button
                key={g.id}
                type="button"
                disabled={!enabled}
                onClick={() => setOpen(g)}
                className="group relative aspect-[4/3] overflow-hidden rounded-2xl border text-left transition-transform hover:-translate-y-0.5 hover:border-esmeralda/70 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <GameArt game={g.id} className="absolute inset-0 h-full w-full transition-transform duration-300 group-hover:scale-105" />
                <span className="absolute left-2 top-2 rounded-md bg-noche/80 px-2 py-0.5 text-[10px] font-bold tracking-wide text-ambar">
                  EXCLUSIVO
                </span>
                <span className="absolute right-2 top-2 rounded-md bg-noche/80 px-2 py-0.5 font-mono text-[10px] text-slate-200">
                  RTP {g.rtp.toFixed(1)}%
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-noche via-noche/80 to-transparent px-3 pb-2.5 pt-8">
                  <span className="block truncate font-display text-sm font-bold sm:text-base">{g.name}</span>
                  <span className="block text-[11px] text-slate-400">
                    {GAME_CATEGORY_LABEL[g.category]} · KickSpin
                  </span>
                </span>
                <span className="absolute inset-0 hidden items-center justify-center bg-noche/40 group-hover:flex">
                  <span className="rounded-full bg-esmeralda px-5 py-2 font-display font-extrabold text-noche shadow-xl">Jugar</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {!enabled && <p className="mt-3 text-sm text-ambar">El casino no está disponible en este momento.</p>}
      </section>

      <p className="text-center text-xs text-slate-500">
        Modo demostración con dinero de prueba. +18 · Juega con responsabilidad.
      </p>

      {/* Mesa de juego */}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-noche/95 backdrop-blur" role="dialog" aria-modal="true" aria-label={open.name}>
          <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-extrabold">{open.name}</p>
              <p className="text-xs text-slate-400">
                {GAME_CATEGORY_LABEL[open.category]} · RTP {open.rtp.toFixed(1)} %
              </p>
            </div>
            <div className="flex items-center gap-3">
              {loggedIn && (
                <span className="hidden rounded-full border px-3 py-1 font-mono text-sm text-esmeralda sm:inline">
                  {formatMoney(balance, currency)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:border-esmeralda"
              >
                Cerrar ✕
              </button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-5xl flex-1 overflow-y-auto p-3 sm:p-6">
            <GamePanel
              key={open.id}
              info={open}
              loggedIn={loggedIn}
              balance={balance}
              currency={currency}
              onBalance={setBalance}
            />
          </div>
        </div>
      )}
    </div>
  );
}
