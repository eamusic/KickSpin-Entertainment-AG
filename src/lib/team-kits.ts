// Camisetas propias para identificar a cada equipo: solo colores y diseño (rayas, mangas…),
// nunca escudos, logos ni marcas de los clubes. Solo presentación.
export type KitPattern = "plain" | "stripes" | "hoops" | "sleeves" | "halves" | "sash" | "band";
export type Kit = { pattern: KitPattern; primary: string; secondary: string };

type Entry = [KitPattern, string, string];

const W = "#FFFFFF";
const B = "#111111";

// Clave: nombre normalizado (minúsculas, sin acentos). Incluye las variantes de The Odds API.
const KITS: Record<string, Entry> = {
  // Premier League
  arsenal: ["sleeves", "#DB0007", W],
  chelsea: ["plain", "#034694", W],
  liverpool: ["plain", "#C8102E", W],
  "manchester city": ["plain", "#6CABDD", W],
  "manchester united": ["plain", "#DA291C", W],
  "tottenham hotspur": ["plain", W, "#132257"],
  "newcastle united": ["stripes", B, W],
  newcastle: ["stripes", B, W],
  "aston villa": ["sleeves", "#670E36", "#95BFE5"],
  "brighton and hove albion": ["stripes", "#0057B8", W],
  brighton: ["stripes", "#0057B8", W],
  "west ham united": ["sleeves", "#7A263A", "#1BB1E7"],
  everton: ["plain", "#003399", W],
  "wolverhampton wanderers": ["plain", "#FDB913", B],
  "crystal palace": ["stripes", "#1B458F", "#C4122E"],
  fulham: ["plain", W, B],
  brentford: ["stripes", "#E30613", W],
  "nottingham forest": ["plain", "#DD0000", W],
  bournemouth: ["stripes", "#DA291C", B],
  "afc bournemouth": ["stripes", "#DA291C", B],
  "leicester city": ["plain", "#003090", W],
  southampton: ["stripes", "#D71920", W],
  "ipswich town": ["plain", "#0044A9", W],
  "leeds united": ["plain", W, "#1D428A"],
  burnley: ["sleeves", "#6C1D45", "#99D6EA"],
  sunderland: ["stripes", "#EB172B", W],
  // La Liga
  "real madrid": ["plain", W, "#FEBE10"],
  barcelona: ["stripes", "#A50044", "#004D98"],
  "atletico madrid": ["stripes", "#CB3524", W],
  sevilla: ["plain", W, "#D7182A"],
  "real betis": ["stripes", "#00954C", W],
  valencia: ["plain", W, B],
  villarreal: ["plain", "#FFE667", "#005187"],
  "athletic club": ["stripes", "#EE2523", W],
  "athletic bilbao": ["stripes", "#EE2523", W],
  "real sociedad": ["stripes", "#0067B1", W],
  "celta vigo": ["plain", "#8AC3EE", "#D21033"],
  osasuna: ["plain", "#D91A21", "#0A346F"],
  getafe: ["plain", "#005999", W],
  girona: ["stripes", "#CD2534", W],
  mallorca: ["plain", "#E20613", B],
  "rayo vallecano": ["sash", W, "#E53027"],
  espanyol: ["stripes", "#007FC8", W],
  alaves: ["stripes", "#0761AF", W],
  "las palmas": ["plain", "#FFE400", "#0055A4"],
  "real valladolid": ["stripes", "#921B88", W],
  leganes: ["stripes", "#0066B3", W],
  // Serie A
  inter: ["stripes", "#0068A8", B],
  "inter milan": ["stripes", "#0068A8", B],
  "ac milan": ["stripes", "#FB090B", B],
  juventus: ["stripes", W, B],
  napoli: ["plain", "#12A0D7", W],
  "as roma": ["plain", "#8E1F2F", "#F0BC42"],
  lazio: ["plain", "#87D8F7", W],
  atalanta: ["stripes", "#1E71B8", B],
  "atalanta bc": ["stripes", "#1E71B8", B],
  fiorentina: ["plain", "#482E92", W],
  torino: ["plain", "#8A1E03", W],
  bologna: ["stripes", "#1A2F48", "#A21C26"],
  genoa: ["halves", "#A11B2E", "#001F4E"],
  // Europa
  "bayern munich": ["plain", "#DC052D", W],
  "borussia dortmund": ["plain", "#FDE100", B],
  "bayer leverkusen": ["plain", "#E32221", B],
  "rb leipzig": ["plain", W, "#DD0741"],
  "paris saint germain": ["band", "#004170", "#DA291C"],
  psg: ["band", "#004170", "#DA291C"],
  benfica: ["plain", "#E83030", W],
  porto: ["stripes", "#00428C", W],
  "fc porto": ["stripes", "#00428C", W],
  "sporting lisbon": ["hoops", "#00804E", W],
  ajax: ["band", W, "#D2122E"],
  celtic: ["hoops", "#018749", W],
  // NBA
  "boston celtics": ["plain", "#007A33", W],
  "miami heat": ["plain", "#98002E", "#F9A01B"],
  "denver nuggets": ["plain", "#0E2240", "#FEC524"],
  "phoenix suns": ["plain", "#1D1160", "#E56020"],
  "los angeles lakers": ["plain", "#552583", "#FDB927"],
  "golden state warriors": ["plain", "#1D428A", "#FFC72C"],
  "chicago bulls": ["plain", "#CE1141", B],
  "new york knicks": ["plain", "#006BB6", "#F58426"],
  "milwaukee bucks": ["plain", "#00471B", "#EEE1C6"],
  "dallas mavericks": ["plain", "#00538C", W],
  "philadelphia 76ers": ["plain", "#006BB6", "#ED174C"],
  "memphis grizzlies": ["plain", "#5D76A9", "#12173F"],
  "brooklyn nets": ["plain", B, W],
  "cleveland cavaliers": ["plain", "#860038", "#FDBB30"],
  "oklahoma city thunder": ["plain", "#007AC1", "#EF3B24"],
  "orlando magic": ["plain", "#0077C0", B],
  "toronto raptors": ["plain", "#CE1141", B],
  "atlanta hawks": ["plain", "#E03A3E", W],
  "houston rockets": ["plain", "#CE1141", W],
  "indiana pacers": ["plain", "#002D62", "#FDBB30"],
  "los angeles clippers": ["plain", "#C8102E", "#1D428A"],
  "la clippers": ["plain", "#C8102E", "#1D428A"],
  "portland trail blazers": ["plain", "#E03A3E", B],
  "utah jazz": ["plain", "#002B5C", "#F9A01B"],
  "washington wizards": ["plain", "#002B5C", "#E31837"],
  "charlotte hornets": ["plain", "#1D1160", "#00788C"],
  "detroit pistons": ["plain", "#C8102E", "#1D42BA"],
  "new orleans pelicans": ["plain", "#0C2340", "#C8102E"],
  "minnesota timberwolves": ["plain", "#0C2340", "#78BE20"],
  "sacramento kings": ["plain", "#5A2D81", W],
  "san antonio spurs": ["plain", "#C4CED4", B],
  // Euroliga
  olympiacos: ["plain", "#E2001A", W],
  panathinaikos: ["plain", "#007841", W],
  fenerbahce: ["stripes", "#FFED00", "#002D72"],
  // NHL
  "toronto maple leafs": ["plain", "#00205B", W],
  "montreal canadiens": ["hoops", "#AF1E2D", "#192168"],
  "boston bruins": ["plain", B, "#FFB81C"],
  "new york rangers": ["plain", "#0038A8", "#CE1126"],
  "edmonton oilers": ["plain", "#041E42", "#FF4C00"],
  // NFL
  "kansas city chiefs": ["plain", "#E31837", "#FFB81C"],
  "buffalo bills": ["plain", "#00338D", "#C60C30"],
  "dallas cowboys": ["plain", "#003594", "#869397"],
  "philadelphia eagles": ["plain", "#004C54", "#A5ACAF"],
  "san francisco 49ers": ["plain", "#AA0000", "#B3995D"],
  "green bay packers": ["plain", "#203731", "#FFB612"],
};

// Para equipos sin ficha: colores estables a partir del nombre
const FALLBACK: [string, string][] = [
  ["#0EA5E9", W],
  ["#F43F5E", W],
  ["#22C55E", "#052E16"],
  ["#F59E0B", "#111827"],
  ["#8B5CF6", W],
  ["#14B8A6", "#042F2E"],
  ["#E11D48", "#FDE68A"],
  ["#1D4ED8", "#FACC15"],
  ["#334155", "#38BDF8"],
  ["#B91C1C", "#111827"],
];
const FALLBACK_PATTERNS: KitPattern[] = ["plain", "stripes", "sleeves", "hoops", "plain", "halves"];

export function normalizeTeam(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(fc|cf|afc|sc)\b/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function kitFor(team: string): Kit {
  const key = normalizeTeam(team);
  const known = KITS[key] ?? KITS[team.toLowerCase()];
  if (known) return { pattern: known[0], primary: known[1], secondary: known[2] };
  const h = hash(key);
  const [primary, secondary] = FALLBACK[h % FALLBACK.length];
  return { pattern: FALLBACK_PATTERNS[(h >>> 8) % FALLBACK_PATTERNS.length], primary, secondary };
}

// Iniciales para los deportes individuales (tenis): "C. Alcaraz" → "CA"
export function initialsOf(name: string) {
  const parts = name.replace(/\./g, " ").split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
