"use client";

import { memo, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { formatMoney } from "@/lib/money";
import { SLOT_MIN_ROUND_MS, SLOT_SYMBOLS, SLOT_WEIGHTS, type SlotSymbolId } from "@/modules/casino/games/catalog";
import { SlotSymbol } from "./GameArt";

// Máquina de 3 rodillos y 3 filas. Solo paga la fila central; las filas de arriba y abajo
// son relleno al azar con los mismos pesos que el motor (nunca "casi premios" fabricados).
// El resultado lo decide siempre el servidor: aquí solo se anima.
//
// Juego responsable: giro mínimo de ~2,5 s, sin turbo, sin juego automático, sin frenar
// los rodillos y sin celebrar lo que no supera la apuesta (dos cerezas = devolución).

export type SlotOutcome = { reels: string[]; multiplier: number; win: number; bet: number };
export type SlotHandle = {
  spin: () => void;
  stop: (o: SlotOutcome) => Promise<void>;
  cancel: () => Promise<void>;
};

const REELS = 3;
const K = 12; // símbolos del tramo que se repite mientras gira
const L = 3 + 2 * K + 3; // largo de la tira
const SPEED = 30; // casillas por segundo
const ACCEL = SPEED / 0.28;
const WIND_MS = 150; // amago hacia arriba antes de arrancar
const MIN_SPIN_MS = 1150;
const STAGGER_MS = 380;
const STOP_CELLS = 7; // casillas que recorre al frenar
const OVERSHOOT = 0.18;
const BOUNCE_MS = 180;
const BLUR_LIGHT = 6; // desenfoque suave a partir de esta velocidad
const BLUR_HEAVY = 16; // y fuerte a partir de esta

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
};

type Status =
  | { kind: "idle" }
  | { kind: "spinning" }
  | { kind: "lose" }
  | { kind: "push" }
  | { kind: "win"; amount: number; mult: number };

// Tira inicial fija (igual en servidor y navegador). Fila central: campana, siete, limón.
const START: SlotSymbolId[][] = [
  ["bar", "campana", "cereza"],
  ["limon", "siete", "diamante"],
  ["cereza", "limon", "bar"],
];
const initialStrips = (): string[][] =>
  START.map((vis, r) => [...vis, ...Array.from({ length: L - 3 }, (_, i) => SLOT_SYMBOLS[(i * 5 + r * 2) % 6])]);

// Casilla memorizada: al fijar el resultado de un rodillo solo cambian sus 3 casillas
const Cell = memo(function Cell({ s }: { s: string }) {
  return (
    <div className="flex shrink-0 items-center justify-center" style={{ height: `${100 / (L + 1)}%` }}>
      <SlotSymbol symbol={s} className="h-[72%] w-auto max-w-[80%]" />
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

function pickWeighted(): SlotSymbolId {
  let n = Math.random() * 100;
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

  function tone(freq: number, at: number, dur: number, type: OscillatorType, gain: number) {
    const c = ctx();
    if (!c) return;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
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
    land: (i: number) => tone(110 + i * 18, 0, 0.12, "triangle", 0.35),
    win: (big: boolean) => {
      const notes = big ? [523, 659, 784, 1047, 784, 1047, 1319] : [659, 784, 1047];
      notes.forEach((f, i) => tone(f, i * 0.09, 0.22, "sine", 0.18));
    },
  };
}

type Coin = { id: number; dx: number; dy: number; rot: number; delay: number; size: number };

export function SlotMachine({ ref, currency }: { ref?: Ref<SlotHandle>; currency: string }) {
  const blurId = useId();
  const [strips, setStrips] = useState<string[][]>(initialStrips);
  const stripsRef = useRef(strips);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [shown, setShown] = useState(0); // contador de la ganancia
  const [coins, setCoins] = useState<Coin[]>([]);
  const [winReels, setWinReels] = useState<number[]>([]);
  const [under, setUnder] = useState<string[]>(["limon", "cereza", "campana"]); // casilla oculta bajo cada tira
  const [resultText, setResultText] = useState("");
  const sfx = useSfx();

  const reels = useRef<Reel[]>(
    Array.from({ length: REELS }, () => ({ p: 0, v: 0, phase: "idle" as Phase, t0: 0, last: 0, p0: 0, target: 0, final: 0, dur: 0, stopAt: null, blur: 0 as const })),
  );
  const stripEls = useRef<(HTMLDivElement | null)[]>([]);
  const raf = useRef<number | null>(null);
  const countRaf = useRef<number | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetPending = useRef(false);
  const spinStart = useRef(0);
  const finals = useRef<string[][]>([]);
  const prevVisible = useRef<string[][]>([]);
  const outcome = useRef<SlotOutcome | null>(null);
  const done = useRef<(() => void) | null>(null);
  const reduced = useRef(false);

  useEffect(() => {
    stripsRef.current = strips;
  }, [strips]);

  // Al cerrar la mesa a mitad de giro: se para todo y se libera a quien espera el resultado
  const closeSfx = sfx.close;
  useEffect(
    () => () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      if (countRaf.current) cancelAnimationFrame(countRaf.current);
      if (settleTimer.current) clearTimeout(settleTimer.current);
      done.current?.();
      done.current = null;
      closeSfx();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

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

  function present() {
    const o = outcome.current;
    outcome.current = null;
    if (!o) {
      setStatus({ kind: "idle" });
      return;
    }
    setResultText(`Resultado: ${o.reels.map((x) => NAMES[x] ?? x).join(", ")}.`);
    if (o.win > o.bet) {
      const big = o.multiplier >= 60;
      setStatus({ kind: "win", amount: o.win, mult: o.multiplier });
      // Solo tres iguales pagan más que la apuesta: se iluminan los tres rodillos
      setWinReels([0, 1, 2]);
      sfx.win(big);
      if (!reduced.current) {
        const n = big ? 42 : 18;
        setCoins(
          Array.from({ length: n }, (_, id) => ({
            id: Date.now() + id,
            dx: (Math.random() - 0.5) * (big ? 520 : 320),
            dy: -60 - Math.random() * (big ? 260 : 160),
            rot: (Math.random() - 0.5) * 720,
            delay: Math.random() * (big ? 500 : 250),
            size: 12 + Math.random() * 10,
          })),
        );
        const dur = Math.min(2600, 700 + o.multiplier * 8);
        const t0 = performance.now();
        const count = (now: number) => {
          const x = Math.min(1, (now - t0) / dur);
          setShown(Math.round(o.win * easeOutCubic(x)));
          countRaf.current = x < 1 ? requestAnimationFrame(count) : null;
        };
        countRaf.current = requestAnimationFrame(count);
      } else {
        setShown(o.win);
      }
    } else {
      setStatus({ kind: o.win === o.bet && o.win > 0 ? "push" : "lose" });
    }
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
          a.v = Math.min(SPEED, a.v + ACCEL * dt);
          a.p += a.v * dt;
          if (a.p >= 3 + K) a.p -= K;
          // Solo se frena a velocidad plena: así la frenada dura siempre lo mismo (~0,7 s)
          if (a.stopAt !== null && now >= a.stopAt && a.v >= SPEED && finals.current[r]) {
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
            navigator.vibrate?.(12);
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

  // Al empezar un giro se reconstruye la tira y se vuelve a la posición 0 antes de pintar
  useLayoutEffect(() => {
    if (!resetPending.current) return;
    resetPending.current = false;
    const now = performance.now();
    reels.current.forEach((a, r) => {
      // Cada rodillo arranca 40 ms después del anterior, como al tirar de una palanca
      Object.assign(a, { p: 0, v: 0, phase: "wind", t0: now + r * 40, last: now });
      paint(r);
    });
    raf.current = requestAnimationFrame(tick);
  });

  function visible(r: number) {
    const a = reels.current[r];
    const base = Math.round(a.p);
    return stripsRef.current[r].slice(base, base + 3);
  }

  function fillerRows(mid: string[]) {
    // Relleno al azar; se evita que una fila que no paga muestre tres iguales y confunda
    const row = () => {
      let r: string[];
      do r = mid.map(() => pickWeighted());
      while (r[0] === r[1] && r[1] === r[2]);
      return r;
    };
    return { bottom: row(), top: row() };
  }

  function settleStatic(fin: string[][]) {
    setStrips((prev) => prev.map((s, r) => [...fin[r], ...s.slice(3)]));
    reels.current.forEach((a, r) => {
      Object.assign(a, { p: 0, v: 0, phase: "idle", stopAt: null, blur: 0 });
      paint(r);
    });
  }

  useImperativeHandle(ref, () => ({
    spin() {
      sfx.unlock();
      reduced.current = prefersReducedMotion();
      setStatus({ kind: "spinning" });
      setCoins([]);
      setWinReels([]);
      setShown(0);
      setResultText("");
      if (countRaf.current) cancelAnimationFrame(countRaf.current);
      countRaf.current = null;
      reels.current.forEach((a) => (a.stopAt = null));
      outcome.current = null;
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
      const { bottom, top } = fillerRows(o.reels);
      finals.current = o.reels.map((mid, r) => [bottom[r], mid, top[r]]);
      if (reduced.current) {
        // Sin animación, pero con el mismo tiempo mínimo por ronda
        const wait = Math.max(0, spinStart.current + SLOT_MIN_ROUND_MS - performance.now());
        return new Promise<void>((resolve) => {
          done.current = resolve;
          settleTimer.current = setTimeout(() => {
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
          a.stopAt = now + r * 120;
        });
      });
    },
  }));

  const winning = status.kind === "win";

  return (
    <div className="relative w-full max-w-[560px]">
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id={`${blurId}-1`}>
          <feGaussianBlur stdDeviation="0 4" />
        </filter>
        <filter id={`${blurId}-2`}>
          <feGaussianBlur stdDeviation="0 10" />
        </filter>
      </svg>

      {/* Marco */}
      <div className="relative rounded-[28px] bg-gradient-to-b from-amber-300 via-ambar to-amber-700 p-[3px] shadow-[0_20px_60px_-15px_rgba(245,158,11,0.45)]">
        <div className="rounded-[25px] bg-gradient-to-b from-pizarra to-noche p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-display text-sm font-extrabold tracking-[0.25em] text-ambar sm:text-base">LUCKY KICK 7</p>
            <button
              type="button"
              onClick={() => sfx.setOn(!sfx.on)}
              aria-pressed={sfx.on}
              aria-label="Sonido"
              className="rounded-full border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-ambar"
            >
              {sfx.on ? "🔊 Sonido" : "🔇 Sonido"}
            </button>
          </div>

          <div className="relative">
            {/* Indicadores de la línea que paga */}
            <span className="absolute -left-2.5 top-1/2 z-10 h-0 w-0 -translate-y-1/2 border-y-[7px] border-l-[9px] border-y-transparent border-l-ambar sm:-left-3" />
            <span className="absolute -right-2.5 top-1/2 z-10 h-0 w-0 -translate-y-1/2 border-y-[7px] border-r-[9px] border-y-transparent border-r-ambar sm:-right-3" />

            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: REELS }, (_, r) => (
                <div
                  key={r}
                  className="relative aspect-[2/3] overflow-hidden rounded-xl bg-gradient-to-b from-slate-300 via-white to-slate-300 shadow-inner"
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
                  {/* Sombras de cilindro */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/35" />
                  {/* Foco en el ganador */}
                  {winning && (
                    <>
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-noche/55 ks-fade" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-noche/55 ks-fade" />
                      {winReels.includes(r) && (
                        <div className="ks-win-cell pointer-events-none absolute inset-x-1 top-1/3 h-1/3 rounded-lg ring-4 ring-ambar" />
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Línea central */}
            <div
              className={
                "pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full " +
                (winning ? "ks-win-line bg-ambar" : "bg-ambar/25")
              }
            />

            {/* Monedas */}
            {coins.length > 0 && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-20" aria-hidden>
                {coins.map((c) => (
                  <span
                    key={c.id}
                    className="ks-coin absolute rounded-full border border-amber-200 bg-gradient-to-br from-amber-200 via-ambar to-amber-600 shadow"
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
                  />
                ))}
              </div>
            )}
          </div>

          {/* Marcador */}
          <p className="sr-only" aria-live="polite">{resultText}</p>
          <div className="mt-3 flex min-h-[52px] items-center justify-center rounded-xl border border-slate-800 bg-noche/80 px-3 text-center" aria-live="polite">
            {status.kind === "idle" && <p className="text-sm text-slate-400">Pulsa Girar o la barra espaciadora</p>}
            {status.kind === "spinning" && <p className="font-display text-base font-bold text-slate-200">¡Buena suerte!</p>}
            {status.kind === "lose" && <p className="text-sm text-slate-400">Sin premio esta vez</p>}
            {status.kind === "push" && <p className="text-sm text-slate-300">Dos cerezas: recuperas tu apuesta</p>}
            {status.kind === "win" && (
              <p className={"font-display font-extrabold text-ambar " + (status.mult >= 60 ? "ks-pop text-2xl sm:text-3xl" : "text-xl")}>
                {status.mult >= 60 ? "¡GRAN PREMIO! " : "¡Premio! "}
                <span aria-hidden className="font-mono tabular-nums">{formatMoney(shown, currency)}</span>
                <span className="sr-only">{formatMoney(status.amount, currency)}</span>
                <span className="ml-2 align-middle text-xs font-bold text-amber-200/80">x{status.mult}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
