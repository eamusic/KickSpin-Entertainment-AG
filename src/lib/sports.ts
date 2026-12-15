// Presentación de deportes: agrupa las ligas del proveedor (sport_key de The Odds API)
// por deporte, con un nombre en español. Solo etiquetas: las reglas viven en sportsbook.
export type SportGroup =
  | "futbol"
  | "baloncesto"
  | "tenis"
  | "futbol-americano"
  | "hockey"
  | "beisbol"
  | "combate"
  | "otros";

const PREFIXES: [string, SportGroup][] = [
  ["soccer_", "futbol"],
  ["basketball_", "baloncesto"],
  ["tennis_", "tenis"],
  ["americanfootball_", "futbol-americano"],
  ["icehockey_", "hockey"],
  ["baseball_", "beisbol"],
  ["mma_", "combate"],
  ["boxing_", "combate"],
];

export const SPORT_LABEL: Record<SportGroup, string> = {
  futbol: "Fútbol",
  baloncesto: "Baloncesto",
  tenis: "Tenis",
  "futbol-americano": "Fútbol americano",
  hockey: "Hockey",
  beisbol: "Béisbol",
  combate: "Deportes de combate",
  otros: "Otros",
};

export function sportGroupOf(sportKey: string): SportGroup {
  return PREFIXES.find(([prefix]) => sportKey.startsWith(prefix))?.[1] ?? "otros";
}

export function isSportGroup(value: string | undefined): value is SportGroup {
  return !!value && value in SPORT_LABEL;
}
