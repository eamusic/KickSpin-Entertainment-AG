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
    tagline: "5 rodillos y 20 líneas. Cinco diamantes pagan x1400 la línea.",
    category: "tragamonedas",
    rtp: 96.3,
    maxMultiplier: "x1400 / línea",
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

// Tragamonedas 5×3 con 20 líneas fijas. Paga de 3, 4 o 5 iguales desde el primer rodillo por la izquierda.
// Pagos en múltiplos de la apuesta por línea (apuesta total / 20). RTP teórico exacto: 96,31 %
// (cada línea ve una fila por rodillo; la probabilidad de cada símbolo es su frecuencia en la tira).
export const SLOT_SYMBOLS = ["cereza", "limon", "campana", "bar", "siete", "diamante"] as const;
export type SlotSymbolId = (typeof SLOT_SYMBOLS)[number];
export const SLOT_REELS = 5;
export const SLOT_ROWS = 3;
// Veces que aparece cada símbolo en cada tira de 40 posiciones
export const SLOT_WEIGHTS: Record<SlotSymbolId, number> = { cereza: 11, limon: 9, campana: 7, bar: 6, siete: 4, diamante: 3 };
// Pago por 3, 4 y 5 iguales
export const SLOT_PAYS: Record<SlotSymbolId, readonly [number, number, number]> = {
  cereza: [8, 20, 70],
  limon: [11, 35, 110],
  campana: [17, 55, 170],
  bar: [28, 85, 280],
  siete: [56, 210, 700],
  diamante: [112, 420, 1400],
};
// Fila (0 arriba, 1 centro, 2 abajo) de cada línea en los 5 rodillos
export const SLOT_LINES: readonly (readonly number[])[] = [
  [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 0, 2, 0, 0], [2, 2, 0, 2, 2], [0, 2, 0, 2, 0],
];
export const SLOT_RTP = 96.31;
// La apuesta total debe repartirse en céntimos enteros entre las 20 líneas
export const SLOT_BET_STEP = 20;
// Símbolos que generan expectativa en el siguiente rodillo cuando ya van alineados
export const SLOT_HOT_SYMBOLS: readonly SlotSymbolId[] = ["siete", "diamante"];

export type SlotLineWin = { line: number; symbol: SlotSymbolId; count: number; pay: number };

// Evalúa la rejilla [rodillo][fila]. Lo usan el servidor (pago) y la pantalla (dibujo de líneas).
export function evaluateSlotGrid(grid: readonly (readonly string[])[], bet: number): SlotLineWin[] {
  const wins: SlotLineWin[] = [];
  SLOT_LINES.forEach((rows, i) => {
    const first = grid[0][rows[0]] as SlotSymbolId;
    let count = 1;
    while (count < SLOT_REELS && grid[count][rows[count]] === first) count++;
    if (count >= 3) {
      const mult = SLOT_PAYS[first][count - 3];
      wins.push({ line: i + 1, symbol: first, count, pay: Math.floor((bet * mult) / SLOT_LINES.length) });
    }
  });
  return wins;
}

// Juego responsable: un giro de tragamonedas dura al menos esto (pantalla y servidor)
export const SLOT_MIN_ROUND_MS = 2500;
