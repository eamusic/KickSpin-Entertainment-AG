"use client";

import { memo, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import Link from "next/link";
import { formatMoney } from "@/lib/money";
import {
  SLOT_HOT_SYMBOLS,
  SLOT_LINES,
  SLOT_MIN_ROUND_MS,
  SLOT_REELS,
  SLOT_SYMBOLS,
  SLOT_WEIGHTS,
  type SlotLineWin,
  type SlotSymbolId,
} from "@/modules/casino/games/catalog";
import { SlotSymbol } from "./GameArt";

// Tragamonedas 5×3 con 20 líneas. El resultado (rejilla y líneas premiadas) lo decide el servidor;
// aquí solo se anima. La rejilla que se ve es exactamente la que se paga.
//
// Juego responsable: ronda mínima de 2,5 s, sin turbo, sin juego automático, sin frenar los
// rodillos. La expectativa del rodillo siguiente solo aparece cuando el premio aún es posible
// con lo que ya ha caído, y no cambia el resultado. Lo que no supera la apuesta no se celebra.

export type SlotOutcome = { grid: string[][]; wins: SlotLineWin[]; win: number; bet: number };
export type SlotHandle = {
  spin: () => void;
  stop: (o: SlotOutcome) => Promise<void>;
  cancel: () => Promise<void>;
};

const REELS = SLOT_REELS;
const K = 12; // tramo que se repite mientras gira
const L = 3 + 2 * K + 3; // largo de la tira
const SPEED = 30; // casillas por segundo
const HOT_SPEED = 42; // más rápido mientras crece la expectativa
const ACCEL = SPEED / 0.28;
const WIND_MS = 150;
const MIN_SPIN_MS = 1000;
const STAGGER_MS = 230;
const ANTIC_MS = 1600; // tiempo extra del rodillo con expectativa
const STOP_CELLS = 7;
const OVERSHOOT = 0.18;
const BOUNCE_MS = 180;
const BLUR_LIGHT = 6;
const BLUR_HEAVY = 16;
const LINE_CYCLE_MS = 1300;

const LINE_COLORS = ["#F59E0B", "#10B981", "#38BDF8", "#F43F5E", "#A78BFA", "#FACC15", "#FB923C", "#34D399", "#60A5FA", "#F472B6"];

type Phase = "idle" | "wind" | "spin" | "stop" | "bounce";
type Reel = {
  p: number;
  v: number;
  phase: Phase;
  t0: number;
  last: number;
  p0: number;
  target: number;
  final: number;
  dur: number;
  stopAt: number | null;
  blur: 0 | 1 | 2;
  hotChecked: boolean;
  hot: boolean;
};

type Tier = "normal" | "gran" | "mega" | "epico";
type Status =
  | { kind: "idle" }
  | { kind: "spinning" }
  | { kind: "tension" }
  | { kind: "lose" }
  | { kind: "back"; amount: number }
  | { kind: "win"; amount: number; tier: Tier };

const TIER_LABEL: Record<Tier, string> = {
  normal: "¡Premio!",
  gran: "¡GRAN PREMIO!",
  mega: "¡MEGA PREMIO!",
  epico: "¡PREMIO ÉPICO!",
};

function tierOf(win: number, bet: number): Tier {
  const x = win / bet;
  return x >= 40 ? "epico" : x >= 15 ? "mega" : x >= 5 ? "gran" : "normal";
}

// Tira inicial fija (igual en servidor y navegador)
const initialStrips = (): string[][] =>
  Array.from({ length: REELS }, (_, r) => Array.from({ length: L }, (_, i) => SLOT_SYMBOLS[(i * 5 + r * 3 + (i >> 1)) % 6]));

const Cell = memo(function Cell({ s }: { s: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center" style={{ height: `${100 / (L + 1)}%` }}>
      <SlotSymbol symbol={s} className="h-[78%] w-auto max-w-[86%]" />
    </div>
  );
});

const NAMES: Record<string, string> = {
  cereza: "Cereza",
  limon: "Limón",
  campana: "Campana",
  bar: "BAR",
  siete: "Siete",
  diamante: "Diamante",
};

const TOTAL_WEIGHT = SLOT_SYMBOLS.reduce((a, s) => a + SLOT_WEIGHTS[s], 0);
function pickWeighted(): SlotSymbolId {
  let n = Math.random() * TOTAL_WEIGHT;
  for (const s of SLOT_SYMBOLS) {
    if (n < SLOT_WEIGHTS[s]) return s;
    n -= SLOT_WEIGHTS[s];
  }
  return "cereza";
}

const easeOutCubic = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ¿Puede el rodillo r completar un premio de símbolo alto? (r ≥ 2 y los anteriores ya alineados)
function hotLines(grid: string[][], r: number) {
  if (r < 2) return [] as { line: number; symbol: string }[];
  const out: { line: number; symbol: string }[] = [];
  SLOT_LINES.forEach((rows, i) => {
    const s = grid[0][rows[0]];
    if (!(SLOT_HOT_SYMBOLS as readonly string[]).includes(s)) return;
    for (let k = 1; k < r; k++) if (grid[k][rows[k]] !== s) return;
    out.push({ line: i, symbol: s });
  });
  return out;
}

// Sonidos sintetizados (sin archivos). El contexto se crea con el primer clic del jugador.
function useSfx() {
  const ctxRef = useRef<AudioContext | null>(null);
  const [on, setOn] = useState(true);
  const onRef = useRef(on);
  useEffect(() => {
    onRef.current = on;
  }, [on]);

  function ctx() {
    if (!onRef.current) return null;
    if (!ctxRef.current) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctxRef.current = new AC();
    }
    return ctxRef.current;
  }

  function tone(freq: number, at: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    on,
    setOn,
    close: () => {
      void ctxRef.current?.close();
      ctxRef.current = null;
    },
    unlock: () => void ctx()?.resume(),
    land: (i: number) => tone(95 + i * 14, 0, 0.12, "triangle", 0.32),
    // Redoble que acelera y sube de tono durante la expectativa
    tension: (ms: number) => {
      let t = 0;
      for (let k = 0; k < 60 && t < ms / 1000; k++) {
        const x = t / (ms / 1000);
        tone(180 + x * 420, t, 0.07, "square", 0.05 + x * 0.06);
        t += 0.11 - x * 0.07;
      }
    },
    win: (tier: Tier) => {
      const melody: Record<Tier, number[]> = {
        normal: [659, 784, 1047],
        gran: [523, 659, 784, 1047, 784, 1047, 1319],
        mega: [523, 659, 784, 1047, 1319, 1047, 1319, 1568, 1319, 1568, 2093],
        epico: [392, 523, 659, 784, 1047, 784, 1047, 1319, 1047, 1319, 1568, 1319, 1568, 2093, 1568, 2093, 2637],
      };
      melody[tier].forEach((f, i) => {
        tone(f, i * 0.1, 0.26, "sine", 0.17);
        if (tier !== "normal") tone(f / 2, i * 0.1, 0.22, "triangle", 0.08);
      });
      if (tier !== "normal") {
        // Lluvia de monedas
        const n = tier === "epico" ? 40 : tier === "mega" ? 28 : 16;
        for (let i = 0; i < n; i++) tone(2200 + Math.random() * 1600, 0.25 + i * 0.07 + Math.random() * 0.04, 0.05, "sine", 0.04);
      }
    },
  };
}

type Coin = { id: number; dx: number; dy: number; rot: number; delay: number; size: number };

export function SlotMachine({
  ref,
  currency,
  loggedIn,
  balance,
  stake,
  onStakeDown,
  onStakeUp,
  canDown,
  canUp,
  onSpin,
  spinDisabled,
  busy,
}: {
  ref?: Ref<SlotHandle>;
  currency: string;
  loggedIn: boolean;
  balance: number;
  stake: number;
  onStakeDown: () => void;
  onStakeUp: () => void;
  canDown: boolean;
  canUp: boolean;
  onSpin: () => void;
  spinDisabled: boolean;
  busy: boolean;
}) {
  const blurId = useId();
  const [strips, setStrips] = useState<string[][]>(initialStrips);
  const stripsRef = useRef(strips);
  const [under, setUnder] = useState<string[]>(() => Array.from({ length: REELS }, (_, r) => SLOT_SYMBOLS[r % 6]));
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [shown, setShown] = useState(0);
  const [coins, setCoins] = useState<Coin[]>([]);
  const [wins, setWins] = useState<SlotLineWin[]>([]);
  const [winGrid, setWinGrid] = useState<string[][] | null>(null);
  const [cycle, setCycle] = useState(-1); // -1 = todas las líneas; n = línea n de la lista
  const [overlay, setOverlay] = useState(false);
  const [hotReel, setHotReel] = useState(-1);
  const [hotCells, setHotCells] = useState<string[]>([]); // "rodillo-fila"
  const [resultText, setResultText] = useState("");
  const sfx = useSfx();

  const reels = useRef<Reel[]>(
    Array.from({ length: REELS }, () => ({
      p: 0,
      v: 0,
      phase: "idle" as Phase,
      t0: 0,
      last: 0,
      p0: 0,
      target: 0,
      final: 0,
      dur: 0,
      stopAt: null,
      blur: 0 as const,
      hotChecked: false,
      hot: false,
    })),
  );
  const stripEls = useRef<(HTMLDivElement | null)[]>([]);
  const frameEl = useRef<HTMLDivElement | null>(null);
  const raf = useRef<number | null>(null);
  const countRaf = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const cycleTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const resetPending = useRef(false);
  const spinStart = useRef(0);
  const grid = useRef<string[][] | null>(null);
  const finals = useRef<string[][]>([]);
  const prevVisible = useRef<string[][]>([]);
  const outcome = useRef<SlotOutcome | null>(null);
  const done = useRef<(() => void) | null>(null);
  const reduced = useRef(false);
  const skipCount = useRef<(() => void) | null>(null);

  useEffect(() => {
    stripsRef.current = strips;
  }, [strips]);

  const closeSfx = sfx.close;
  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      if (countRaf.current) cancelAnimationFrame(countRaf.current);
      if (cycleTimer.current) clearInterval(cycleTimer.current);
      timers.current.forEach(clearTimeout);
      done.current?.();
      done.current = null;
      closeSfx();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function later(fn: () => void, ms: number) {
    timers.current.push(setTimeout(fn, ms));
  }

  function paint(r: number) {
    const el = stripEls.current[r];
    const a = reels.current[r];
    if (!el) return;
    el.style.transform = `translate3d(0, ${(a.p / (L + 1)) * 100}%, 0)`;
    const blur = a.v > BLUR_HEAVY ? 2 : a.v > BLUR_LIGHT ? 1 : 0;
    if (blur !== a.blur) {
      a.blur = blur;
      el.style.filter = blur ? `url(#${CSS.escape(blurId)}-${blur})` : "none";
    }
    el.style.willChange = a.phase === "idle" ? "auto" : "transform";
  }

  function clearPresentation() {
    if (countRaf.current) cancelAnimationFrame(countRaf.current);
    countRaf.current = null;
    if (cycleTimer.current) clearInterval(cycleTimer.current);
    cycleTimer.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    skipCount.current = null;
    setCoins([]);
    setWins([]);
    setWinGrid(null);
    setCycle(-1);
    setOverlay(false);
    setShown(0);
    setHotReel(-1);
    setHotCells([]);
    setResultText("");
  }

  function present() {
    const o = outcome.current;
    outcome.current = null;
    setHotReel(-1);
    setHotCells([]);
    if (!o) {
      setStatus({ kind: "idle" });
      return;
    }
    setResultText(
      `Resultado: ${o.grid.map((col) => col.map((x) => NAMES[x] ?? x).join("/")).join(", ")}. ` +
        (o.win > 0 ? `Premio de ${formatMoney(o.win, currency)} en ${o.wins.length} líneas.` : "Sin premio."),
    );
    if (o.wins.length) {
      // Primero todas las líneas premiadas; luego se recorren una a una con su importe
      setWins(o.wins);
      setWinGrid(o.grid);
      setCycle(-1);
      if (o.wins.length > 1) {
        let i = -1;
        cycleTimer.current = setInterval(() => {
          i = i + 1 >= o.wins.length ? -1 : i + 1;
          setCycle(i);
        }, LINE_CYCLE_MS);
      }
    }
    if (o.win > o.bet) {
      const tier = tierOf(o.win, o.bet);
      setStatus({ kind: "win", amount: o.win, tier });
      sfx.win(tier);
      if (reduced.current) {
        setShown(o.win);
        return;
      }
      const n = { normal: 14, gran: 40, mega: 70, epico: 110 }[tier];
      const spread = tier === "normal" ? 300 : 620;
      setCoins(
        Array.from({ length: n }, (_, id) => ({
          id: Date.now() + id,
          dx: (Math.random() - 0.5) * spread,
          dy: -80 - Math.random() * (tier === "normal" ? 160 : 340),
          rot: (Math.random() - 0.5) * 900,
          delay: Math.random() * (tier === "normal" ? 250 : 1400),
          size: 12 + Math.random() * 12,
        })),
      );
      if (tier !== "normal") {
        setOverlay(true);
        frameEl.current?.animate(
          [
            { transform: "translate(0,0)" },
            { transform: "translate(-4px,2px)" },
            { transform: "translate(4px,-2px)" },
            { transform: "translate(-3px,-1px)" },
            { transform: "translate(0,0)" },
          ],
          { duration: 420, iterations: tier === "epico" ? 3 : tier === "mega" ? 2 : 1 },
        );
      }
      const dur = { normal: 900, gran: 2600, mega: 3800, epico: 5200 }[tier];
      const t0 = performance.now();
      const finish = () => {
        if (countRaf.current) cancelAnimationFrame(countRaf.current);
        countRaf.current = null;
        skipCount.current = null;
        setShown(o.win);
        if (tier !== "normal") later(() => setOverlay(false), 1800);
      };
      skipCount.current = finish;
      const count = (now: number) => {
        const x = Math.min(1, (now - t0) / dur);
        setShown(Math.round(o.win * easeOutCubic(x)));
        if (x < 1) countRaf.current = requestAnimationFrame(count);
        else finish();
      };
      countRaf.current = requestAnimationFrame(count);
    } else if (o.win > 0) {
      // Devuelve como mucho lo apostado: se informa, sin celebrarlo
      setStatus({ kind: "back", amount: o.win });
    } else {
      setStatus({ kind: "lose" });
    }
  }

  // Expectativa en el rodillo r: brilla, gira más rápido y tarda ANTIC_MS más en parar
  function startTension(r: number, now: number) {
    if (!grid.current || reduced.current) return false;
    const hot = hotLines(grid.current, r);
    if (!hot.length) return false;
    const a = reels.current[r];
    a.hot = true;
    a.hotChecked = true;
    const until = now + ANTIC_MS;
    reels.current.forEach((b, k) => {
      if (k >= r && b.stopAt !== null) b.stopAt = Math.max(b.stopAt, until) + (k - r) * STAGGER_MS;
    });
    setHotReel(r);
    setHotCells(hot.flatMap(({ line }) => Array.from({ length: r }, (_, k) => `${k}-${SLOT_LINES[line][k]}`)));
    setStatus({ kind: "tension" });
    sfx.tension(ANTIC_MS);
    return true;
  }

  function startStop(a: Reel, r: number, now: number) {
    const F = Math.floor(a.p) + STOP_CELLS;
    const fin = finals.current[r];
    setStrips((prev) => prev.map((st, i) => (i === r ? [...st.slice(0, F), ...fin, ...st.slice(F + 3)] : st)));
    a.p0 = a.p;
    a.final = F;
    a.target = F + OVERSHOOT;
    a.dur = (3 * (a.target - a.p0) * 1000) / Math.max(a.v, SPEED * 0.8);
    a.t0 = now;
    a.phase = "stop";
  }

  function tick(now: number) {
    let moving = false;
    reels.current.forEach((a, r) => {
      const dt = Math.min(0.05, (now - a.last) / 1000);
      a.last = now;
      switch (a.phase) {
        case "wind": {
          const x = Math.max(0, (now - a.t0) / WIND_MS);
          if (x >= 1) {
            a.phase = "spin";
            a.p = 0;
          } else {
            a.p = -0.22 * Math.sin(Math.PI * x);
          }
          break;
        }
        case "spin": {
          a.v = Math.min(a.hot ? HOT_SPEED : SPEED, a.v + ACCEL * dt);
          a.p += a.v * dt;
          if (a.p >= 3 + K) a.p -= K;
          if (a.stopAt !== null && now >= a.stopAt && a.v >= SPEED && finals.current[r]) {
            // Expectativa: si lo ya caído puede completarse con este rodillo, gira más y más rápido
            if (!a.hotChecked && grid.current) {
              a.hotChecked = true;
              if (startTension(r, now)) break;
            }
            startStop(a, r, now);
          }
          break;
        }
        case "stop": {
          const x = Math.min(1, (now - a.t0) / a.dur);
          a.p = a.p0 + (a.target - a.p0) * easeOutCubic(x);
          a.v = ((3 * (a.target - a.p0)) / (a.dur / 1000)) * (1 - x) ** 2;
          if (x >= 1) {
            a.phase = "bounce";
            a.t0 = now;
            a.v = 0;
            sfx.land(r);
            navigator.vibrate?.(a.hot ? 40 : 12);
            if (a.hot) {
              a.hot = false;
              setHotReel((h) => (h === r ? -1 : h));
              // Si el siguiente rodillo todavía puede alargar la línea, la expectativa sigue sin pausa
              const next = reels.current[r + 1];
              const keeps = next?.hot || (next?.phase === "spin" && !next.hotChecked && startTension(r + 1, now));
              if (!keeps) {
                setStatus((st) => (st.kind === "tension" ? { kind: "spinning" } : st));
              }
            }
          }
          break;
        }
        case "bounce": {
          const x = Math.min(1, (now - a.t0) / BOUNCE_MS);
          a.p = a.target + (a.final - a.target) * easeInOut(x);
          if (x >= 1) {
            a.p = a.final;
            a.phase = "idle";
            a.stopAt = null;
          }
          break;
        }
      }
      if (a.phase !== "idle") moving = true;
      paint(r);
    });
    if (moving) {
      raf.current = requestAnimationFrame(tick);
    } else {
      raf.current = null;
      present();
      done.current?.();
      done.current = null;
    }
  }

  useLayoutEffect(() => {
    if (!resetPending.current) return;
    resetPending.current = false;
    const now = performance.now();
    reels.current.forEach((a, r) => {
      // Cada rodillo arranca un poco después del anterior, como al tirar de una palanca
      Object.assign(a, { p: 0, v: 0, phase: "wind", t0: now + r * 35, last: now, hot: false, hotChecked: false });
      paint(r);
    });
    raf.current = requestAnimationFrame(tick);
  });

  function visible(r: number) {
    const a = reels.current[r];
    const base = Math.round(a.p);
    return stripsRef.current[r].slice(base, base + 3);
  }

  function settleStatic(fin: string[][]) {
    setStrips((prev) => prev.map((st, r) => [...fin[r], ...st.slice(3)]));
    reels.current.forEach((a, r) => {
      Object.assign(a, { p: 0, v: 0, phase: "idle", stopAt: null, blur: 0, hot: false });
      paint(r);
    });
  }

  useImperativeHandle(ref, () => ({
    spin() {
      sfx.unlock();
      reduced.current = prefersReducedMotion();
      clearPresentation();
      setStatus({ kind: "spinning" });
      reels.current.forEach((a) => (a.stopAt = null));
      outcome.current = null;
      grid.current = null;
      finals.current = [];
      prevVisible.current = reels.current.map((_, r) => visible(r));
      spinStart.current = performance.now();
      if (reduced.current) return;
      const next = prevVisible.current.map((vis) => {
        const loop = Array.from({ length: K }, pickWeighted);
        return [...vis, ...Array.from({ length: 2 * K }, (_, i) => loop[i % K]), ...Array.from({ length: 3 }, pickWeighted)];
      });
      resetPending.current = true;
      setUnder(next.map(() => pickWeighted()));
      setStrips(next);
    },

    stop(o) {
      outcome.current = o;
      grid.current = o.grid;
      // En la tira el orden es de abajo arriba: [fila 2, fila 1, fila 0]
      finals.current = o.grid.map((col) => [col[2], col[1], col[0]]);
      if (reduced.current) {
        const wait = Math.max(0, spinStart.current + SLOT_MIN_ROUND_MS - performance.now());
        return new Promise<void>((resolve) => {
          done.current = resolve;
          later(() => {
            settleStatic(finals.current);
            present();
            done.current?.();
            done.current = null;
          }, wait);
        });
      }
      return new Promise<void>((resolve) => {
        done.current = resolve;
        const from = Math.max(performance.now(), spinStart.current + MIN_SPIN_MS);
        reels.current.forEach((a, r) => {
          a.stopAt = from + r * STAGGER_MS;
        });
      });
    },

    cancel() {
      outcome.current = null;
      grid.current = null;
      if (reduced.current || !raf.current) {
        if (prevVisible.current.length) settleStatic(prevVisible.current);
        setStatus({ kind: "idle" });
        return Promise.resolve();
      }
      finals.current = prevVisible.current;
      return new Promise<void>((resolve) => {
        done.current = resolve;
        const now = performance.now();
        reels.current.forEach((a, r) => {
          a.hotChecked = true;
          a.stopAt = now + r * 100;
        });
      });
    },
  }));

  // Casillas premiadas de la línea que se muestra (o de todas)
  const shownWins = cycle >= 0 && wins[cycle] ? [wins[cycle]] : wins;
  const winCells = new Set(
    shownWins.flatMap((w) => Array.from({ length: w.count }, (_, k) => `${k}-${SLOT_LINES[w.line - 1][k]}`)),
  );
  const current = cycle >= 0 ? wins[cycle] : null;

  return (
    <div className="relative w-full max-w-[640px] select-none">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id={`${blurId}-1`}>
          <feGaussianBlur stdDeviation="0 4" />
        </filter>
        <filter id={`${blurId}-2`}>
          <feGaussianBlur stdDeviation="0 10" />
        </filter>
      </svg>

      <div
        ref={frameEl}
        className="relative rounded-[28px] bg-gradient-to-b from-amber-200 via-ambar to-amber-800 p-[3px] shadow-[0_24px_70px_-18px_rgba(245,158,11,0.55)]"
      >
        <div className="relative overflow-hidden rounded-[25px] bg-[radial-gradient(ellipse_at_top,_#1e293b,_#020617_70%)] px-2 pb-3 pt-2 sm:px-4 sm:pb-4">
          {/* Cabecera */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="bg-gradient-to-b from-amber-100 via-amber-300 to-amber-600 bg-clip-text font-display text-lg font-black tracking-[0.18em] text-transparent sm:text-2xl">
              LUCKY KICK 7
            </p>
            <button
              type="button"
              onClick={() => sfx.setOn(!sfx.on)}
              aria-pressed={sfx.on}
              aria-label="Sonido"
              className="rounded-full border border-slate-700 bg-noche/70 px-2.5 py-1 text-xs text-slate-300 hover:border-ambar"
            >
              {sfx.on ? "🔊" : "🔇"}
            </button>
          </div>

          {/* Rodillos */}
          <div className="relative">
            <div className="grid grid-cols-5 gap-1 sm:gap-1.5">
              {Array.from({ length: REELS }, (_, r) => (
                <div
                  key={r}
                  className={
                    "relative aspect-[3/8] overflow-hidden rounded-lg bg-gradient-to-b from-slate-300 via-white to-slate-300 shadow-inner sm:rounded-xl " +
                    (hotReel === r ? "ks-hot-reel" : "")
                  }
                >
                  <div
                    ref={(el) => {
                      stripEls.current[r] = el;
                    }}
                    aria-hidden
                    className="absolute inset-x-0 flex flex-col-reverse"
                    style={{ height: `${((L + 1) / 3) * 100}%`, bottom: `-${100 / 3}%` }}
                  >
                    <Cell s={under[r]} />
                    {strips[r].map((sym, i) => (
                      <Cell key={i} s={sym} />
                    ))}
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/35" />
                  {hotReel === r && <div className="ks-hot-glow pointer-events-none absolute inset-0" />}
                  {/* Casillas alineadas durante la expectativa, y premiadas al final */}
                  {[0, 1, 2].map((row) => {
                    const key = `${r}-${row}`;
                    const isHot = hotCells.includes(key);
                    const isWin = !!winGrid && winCells.has(key);
                    const dim = !!winGrid && !winCells.has(key);
                    return (
                      <div key={row} className="pointer-events-none absolute inset-x-0 h-1/3" style={{ top: `${(row * 100) / 3}%` }}>
                        {dim && <div className="ks-fade absolute inset-0 bg-noche/60" />}
                        {(isWin || isHot) && (
                          <div className={"absolute inset-0.5 rounded-md ring-[3px] ring-ambar " + (isWin ? "ks-win-cell" : "ks-hot-cell")} />
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Líneas premiadas */}
            {winGrid && shownWins.length > 0 && (
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden>
                {shownWins.map((w) => {
                  const pts = SLOT_LINES[w.line - 1].map((row, k) => `${k * 20 + 10},${row * 20 + 10}`).join(" ");
                  const color = LINE_COLORS[(w.line - 1) % LINE_COLORS.length];
                  return (
                    <g key={`${cycle}-${w.line}`}>
                      <polyline points={pts} fill="none" stroke="#000" strokeOpacity="0.45" strokeWidth="7" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                      <polyline
                        className="ks-line-draw"
                        points={pts}
                        fill="none"
                        stroke={color}
                        strokeWidth="4"
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        pathLength={100}
                      />
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Importe de la línea que se recorre */}
            {current && !overlay && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
                <span key={cycle} className="ks-pop rounded-full border-2 border-ambar bg-noche/90 px-4 py-1 font-mono text-lg font-extrabold text-ambar shadow-xl sm:text-2xl">
                  {formatMoney(current.pay, currency)}
                </span>
              </div>
            )}

            {/* Gran premio: pantalla completa sobre los rodillos (un toque salta el recuento) */}
            {overlay && status.kind === "win" && (
              <button
                type="button"
                onClick={() => skipCount.current?.()}
                className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden rounded-xl bg-noche/70"
                aria-label="Saltar el recuento"
              >
                <span className="ks-rays pointer-events-none absolute left-1/2 top-1/2 h-[260%] w-[260%] -translate-x-1/2 -translate-y-1/2" />
                <span className="ks-tier relative font-display text-xl font-black tracking-wider text-white drop-shadow-[0_3px_0_#b45309] sm:text-3xl">
                  {TIER_LABEL[status.tier]}
                </span>
                <span className="ks-bigwin relative bg-gradient-to-b from-white via-amber-200 to-amber-500 bg-clip-text font-display text-5xl font-black tabular-nums text-transparent sm:text-7xl">
                  {formatMoney(shown, currency)}
                </span>
              </button>
            )}

            {/* Monedas */}
            {coins.length > 0 && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-30" aria-hidden>
                {coins.map((c) => (
                  <span
                    key={c.id}
                    className="ks-coin absolute flex items-center justify-center rounded-full border border-amber-200 bg-gradient-to-br from-amber-100 via-ambar to-amber-700 text-[9px] font-black text-amber-900 shadow"
                    style={
                      {
                        width: c.size,
                        height: c.size,
                        "--dx": `${c.dx}px`,
                        "--dy": `${c.dy}px`,
                        "--rot": `${c.rot}deg`,
                        animationDelay: `${c.delay}ms`,
                      } as CSSProperties
                    }
                  >
                    K
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Marcador */}
          <p className="sr-only" aria-live="polite">
            {resultText}
          </p>
          <div className="mt-2 flex min-h-[40px] items-center justify-center text-center">
            {status.kind === "idle" && <p className="font-display text-sm font-bold tracking-wide text-slate-300">JUGANDO 20 LÍNEAS</p>}
            {status.kind === "spinning" && <p className="font-display text-sm font-bold text-slate-200">¡Buena suerte!</p>}
            {status.kind === "tension" && <p className="ks-pulse-text font-display text-base font-black text-ambar">¡Puede caer el premio!</p>}
            {status.kind === "lose" && <p className="text-sm text-slate-400">Sin premio esta vez</p>}
            {status.kind === "back" && <p className="text-sm text-slate-300">Recuperas {formatMoney(status.amount, currency)}</p>}
            {status.kind === "win" && (
              <p className="font-display text-lg font-extrabold text-ambar sm:text-xl">
                {current ? (
                  `Línea ${current.line} · ${current.count}× ${NAMES[current.symbol]}`
                ) : (
                  <>
                    {status.tier === "normal" ? "¡USTED GANA! " : `${TIER_LABEL[status.tier]} `}
                    <span aria-hidden className="font-mono tabular-nums">
                      {formatMoney(shown, currency)}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          {/* Mandos dentro de la máquina: siempre a la vista junto a los rodillos */}
          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="text-left">
              <p className="font-mono text-sm font-bold text-white sm:text-base">{loggedIn ? formatMoney(balance, currency) : "—"}</p>
              <p className="text-[10px] font-semibold tracking-widest text-slate-400">SALDO</p>
            </div>

            {loggedIn ? (
              <button
                type="button"
                onClick={onSpin}
                disabled={spinDisabled}
                aria-label={busy ? "Girando" : "Girar"}
                className="group relative flex h-[76px] w-[76px] items-center justify-center rounded-full bg-gradient-to-b from-emerald-300 to-emerald-700 p-[3px] shadow-[0_0_30px_-4px_rgba(16,185,129,0.8)] transition-transform active:scale-95 disabled:opacity-60 disabled:shadow-none sm:h-[88px] sm:w-[88px]"
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-b from-esmeralda to-emerald-800 ring-2 ring-white/30">
                  <svg
                    viewBox="0 0 24 24"
                    className={"h-9 w-9 text-white " + (busy ? "animate-spin" : "transition-transform group-hover:rotate-45")}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="M20 12a8 8 0 1 1-2.34-5.66" />
                    <path d="M20 4v5h-5" />
                  </svg>
                </span>
              </button>
            ) : (
              <Link
                href="/login"
                className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-gradient-to-b from-esmeralda to-emerald-800 text-center font-display text-xs font-extrabold leading-tight text-white ring-2 ring-white/30 sm:h-[88px] sm:w-[88px]"
              >
                Entra
                <br />
                para jugar
              </Link>
            )}

            <div className="flex flex-col items-end">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onStakeDown}
                  disabled={!canDown || busy}
                  aria-label="Bajar apuesta"
                  className="h-7 w-7 rounded-full border border-slate-600 text-sm font-bold disabled:opacity-40"
                >
                  −
                </button>
                <span className="min-w-[64px] text-center font-mono text-sm font-bold text-white sm:text-base">{formatMoney(stake, currency)}</span>
                <button
                  type="button"
                  onClick={onStakeUp}
                  disabled={!canUp || busy}
                  aria-label="Subir apuesta"
                  className="h-7 w-7 rounded-full border border-slate-600 text-sm font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
              <p className="text-[10px] font-semibold tracking-widest text-slate-400">APUESTA TOTAL</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
