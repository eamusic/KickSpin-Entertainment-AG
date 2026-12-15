// Catálogo de los juegos propios. Sin dependencias de servidor: lo usa también el vestíbulo.
// El RTP es el medido por simulación (ver PLANO.md, «Casino: juegos propios»).
export const GAME_IDS = ["tragamonedas", "ruleta", "dados", "crash"] as const;
export type GameId = (typeof GAME_IDS)[number];

export type GameCategory = "tragamonedas" | "mesa" | "instantaneos";

export const GAME_CATEGORY_LABEL: Record<GameCategory, string> = {
  tragamonedas: "Tragamonedas",
  mesa: "Mesa",
  instantaneos: "Instantáneos",
};

export type GameInfo = {
  id: GameId;
  name: string;
  tagline: string;
  category: GameCategory;
  rtp: number;
  maxMultiplier: string;
};

export const GAME_CATALOG: GameInfo[] = [
  {
    id: "tragamonedas",
    name: "Lucky Kick 7",
    tagline: "Tres rodillos clásicos. Tres diamantes pagan x400.",
    category: "tragamonedas",
    rtp: 95.7,
    maxMultiplier: "x400",
  },
  {
    id: "ruleta",
    name: "Ruleta Europea",
    tagline: "Un solo cero. Colores, docenas o pleno x36.",
    category: "mesa",
    rtp: 97.3,
    maxMultiplier: "x36",
  },
  {
    id: "dados",
    name: "Dados Spin",
    tagline: "Elige tu probabilidad y tu premio en un solo tiro.",
    category: "instantaneos",
    rtp: 97,
    maxMultiplier: "x97",
  },
  {
    id: "crash",
    name: "Crash Rocket",
    tagline: "Fija tu retirada antes de que el cohete explote.",
    category: "instantaneos",
    rtp: 97,
    maxMultiplier: "x1000",
  },
];

// En centavos (EUR base). Los límites diarios de juego responsable se aplican aparte.
export const MIN_BET = 100;
export const MAX_BET = 100_000;

// Números rojos de la ruleta europea (el 0 es verde)
export const ROULETTE_RED: ReadonlySet<number> = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

// Tragamonedas: símbolos, pesos sobre 100 y pagos (x apuesta) por 3 iguales. RTP teórico: 95,70 %.
// Los usa el motor (slots.ts) y la pantalla (tabla de pagos y símbolos de relleno de los rodillos).
export const SLOT_SYMBOLS = ["cereza", "limon", "campana", "bar", "siete", "diamante"] as const;
export type SlotSymbolId = (typeof SLOT_SYMBOLS)[number];
export const SLOT_WEIGHTS: Record<SlotSymbolId, number> = { cereza: 30, limon: 26, campana: 20, bar: 12, siete: 8, diamante: 4 };
export const SLOT_PAY3: Record<SlotSymbolId, number> = { cereza: 5, limon: 12, campana: 27, bar: 60, siete: 150, diamante: 400 };
export const SLOT_PAY_TWO_CHERRIES = 1;

// Juego responsable: un giro de tragamonedas dura al menos esto (pantalla y servidor)
export const SLOT_MIN_ROUND_MS = 2500;
