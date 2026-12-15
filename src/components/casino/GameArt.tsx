import type { GameId } from "@/modules/casino/games/catalog";

// Portadas propias de los juegos (SVG, paleta KickSpin). Sin arte de terceros.
export function GameArt({ game, className = "" }: { game: GameId; className?: string }) {
  const id = `g-${game}`;
  return (
    <svg viewBox="0 0 320 240" className={className} role="img" aria-hidden preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={ACCENT[game]} stopOpacity="0.55" />
          <stop offset="60%" stopColor={ACCENT[game]} stopOpacity="0.08" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={BG[game][0]} />
          <stop offset="100%" stopColor={BG[game][1]} />
        </linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill={`url(#${id}-bg)`} />
      <rect width="320" height="240" fill={`url(#${id}-glow)`} />
      <g opacity="0.12" stroke="#fff" strokeWidth="1">
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={-40 + i * 50} y1="240" x2={60 + i * 50} y2="0" />
        ))}
      </g>
      {game === "tragamonedas" && <Slots gold={`url(#${id}-gold)`} />}
      {game === "ruleta" && <Wheel gold={`url(#${id}-gold)`} />}
      {game === "dados" && <Dice />}
      {game === "crash" && <Rocket />}
    </svg>
  );
}

const ACCENT: Record<GameId, string> = {
  tragamonedas: "#F59E0B",
  ruleta: "#10B981",
  dados: "#38BDF8",
  crash: "#F43F5E",
};

const BG: Record<GameId, [string, string]> = {
  tragamonedas: ["#1c1206", "#020617"],
  ruleta: ["#022c22", "#020617"],
  dados: ["#0c1a33", "#020617"],
  crash: ["#2a0a14", "#020617"],
};

function Slots({ gold }: { gold: string }) {
  return (
    <g transform="translate(160 122)">
      <rect x="-112" y="-58" width="224" height="116" rx="18" fill="#0F172A" stroke={gold} strokeWidth="5" />
      {[-70, 0, 70].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="-30" y="-44" width="60" height="88" rx="10" fill="#f8fafc" />
          <text
            x="0"
            y="22"
            textAnchor="middle"
            fontFamily="Montserrat, Arial, sans-serif"
            fontWeight="900"
            fontSize="62"
            fill="#DC2626"
            stroke="#7f1d1d"
            strokeWidth="2"
          >
            7
          </text>
        </g>
      ))}
      <rect x="-120" y="-6" width="10" height="12" rx="3" fill={gold} />
      <rect x="110" y="-6" width="10" height="12" rx="3" fill={gold} />
    </g>
  );
}

function Wheel({ gold }: { gold: string }) {
  const n = 18;
  return (
    <g transform="translate(160 120)">
      <circle r="92" fill={gold} />
      <circle r="84" fill="#0F172A" />
      {Array.from({ length: n }, (_, i) => {
        const a0 = (i / n) * Math.PI * 2;
        const a1 = ((i + 1) / n) * Math.PI * 2;
        // Redondeado: el servidor y el navegador pueden diferir en el último decimal
        const p = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
        const fill = i === 0 ? "#10B981" : i % 2 ? "#DC2626" : "#111827";
        return <path key={i} d={`M ${p(a0, 32)} L ${p(a0, 80)} A 80 80 0 0 1 ${p(a1, 80)} L ${p(a1, 32)} A 32 32 0 0 0 ${p(a0, 32)} Z`} fill={fill} />;
      })}
      <circle r="32" fill={gold} />
      <circle r="12" fill="#0F172A" />
      <circle cx="0" cy="-70" r="7" fill="#f8fafc" />
    </g>
  );
}

function Die({ x, y, r, pips }: { x: number; y: number; r: number; pips: [number, number][] }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x="-42" y="-42" width="84" height="84" rx="16" fill="#f8fafc" />
      <rect x="-42" y="-42" width="84" height="84" rx="16" fill="none" stroke="#38BDF8" strokeWidth="3" />
      {pips.map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r="8" fill="#0F172A" />
      ))}
    </g>
  );
}

function Dice() {
  return (
    <g>
      <Die x={120} y={130} r={-14} pips={[[-20, -20], [0, 0], [20, 20]]} />
      <Die x={205} y={112} r={12} pips={[[-20, -20], [20, -20], [-20, 20], [20, 20], [0, 0]]} />
    </g>
  );
}

function Rocket() {
  return (
    <g>
      <path d="M20 210 C 110 205, 190 170, 270 60" fill="none" stroke="#F43F5E" strokeWidth="6" strokeLinecap="round" />
      <path d="M20 210 C 110 205, 190 170, 270 60 L 270 240 L 20 240 Z" fill="#F43F5E" opacity="0.15" />
      <g transform="translate(262 70) rotate(35)">
        <path d="M0 -38 C 14 -24, 14 8, 10 20 L -10 20 C -14 8, -14 -24, 0 -38 Z" fill="#f8fafc" />
        <circle cx="0" cy="-10" r="6" fill="#38BDF8" />
        <path d="M-10 8 L -20 26 L -10 20 Z M10 8 L 20 26 L 10 20 Z" fill="#F43F5E" />
        <path d="M-6 22 L 0 44 L 6 22 Z" fill="#F59E0B" />
      </g>
      <text x="30" y="70" fontFamily="JetBrains Mono, monospace" fontWeight="800" fontSize="44" fill="#f8fafc">
        x12.4
      </text>
    </g>
  );
}

// Símbolos de la tragamonedas (los nombres vienen del motor del servidor)
export function SlotSymbol({ symbol, className = "h-16 w-16" }: { symbol: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={SYMBOL_NAME[symbol] ?? symbol}>
      {symbol === "cereza" && (
        <g>
          <path d="M32 10 C 30 22, 24 30, 20 38 M32 10 C 36 22, 40 30, 44 40" stroke="#16a34a" strokeWidth="3" fill="none" />
          <path d="M32 10 C 40 6, 48 8, 50 14 C 42 16, 36 14, 32 10 Z" fill="#22c55e" />
          <circle cx="20" cy="44" r="11" fill="#dc2626" />
          <circle cx="44" cy="46" r="11" fill="#ef4444" />
          <circle cx="16" cy="40" r="3" fill="#fecaca" />
        </g>
      )}
      {symbol === "limon" && (
        <g>
          <ellipse cx="32" cy="34" rx="22" ry="16" fill="#facc15" transform="rotate(-20 32 34)" />
          <ellipse cx="26" cy="28" rx="6" ry="3" fill="#fef9c3" transform="rotate(-20 26 28)" />
        </g>
      )}
      {symbol === "campana" && (
        <g>
          <path d="M32 10 C 18 12, 16 26, 16 36 L 12 46 L 52 46 L 48 36 C 48 26, 46 12, 32 10 Z" fill="#f59e0b" />
          <circle cx="32" cy="50" r="5" fill="#b45309" />
          <rect x="29" y="6" width="6" height="6" rx="2" fill="#b45309" />
        </g>
      )}
      {symbol === "bar" && (
        <g>
          <rect x="6" y="20" width="52" height="24" rx="5" fill="#0f172a" stroke="#f8fafc" strokeWidth="3" />
          <text x="32" y="39" textAnchor="middle" fontFamily="Montserrat, Arial" fontWeight="900" fontSize="17" fill="#f8fafc">BAR</text>
        </g>
      )}
      {symbol === "siete" && (
        <text x="32" y="54" textAnchor="middle" fontFamily="Montserrat, Arial" fontWeight="900" fontSize="58" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2">7</text>
      )}
      {symbol === "diamante" && (
        <g>
          <path d="M32 56 L 6 24 L 16 10 L 48 10 L 58 24 Z" fill="#38bdf8" />
          <path d="M6 24 L 58 24 M16 10 L 24 24 L 32 56 L 40 24 L 48 10 M24 24 L 32 10 L 40 24" stroke="#e0f2fe" strokeWidth="2" fill="none" />
        </g>
      )}
    </svg>
  );
}

const SYMBOL_NAME: Record<string, string> = {
  cereza: "Cereza",
  limon: "Limón",
  campana: "Campana",
  bar: "BAR",
  siete: "Siete",
  diamante: "Diamante",
};
