import { useId } from "react";
import type { SportGroup } from "@/lib/sports";
import { initialsOf, kitFor, type Kit } from "@/lib/team-kits";

// Camiseta propia con los colores del equipo (nunca escudos ni logos de los clubes).
// Deportes individuales: avatar con iniciales.
const SHIRT =
  "M13 4 L7 6.5 L1.5 12.5 L6 18.5 L10 15.5 L10 37 Q20 38.5 30 37 L30 15.5 L34 18.5 L38.5 12.5 L33 6.5 L27 4 Q20 9 13 4 Z";
const TANK = "M11.5 3 L15.5 3 Q20 10 24.5 3 L28.5 3 Q28.5 11 31.5 14 L31.5 37 Q20 38.5 8.5 37 L8.5 14 Q11.5 11 11.5 3 Z";
const SLEEVES = "M13 4 L7 6.5 L1.5 12.5 L6 18.5 L10 15.5 L10 9 Z M27 4 L33 6.5 L38.5 12.5 L34 18.5 L30 15.5 L30 9 Z";

function Pattern({ kit, tank }: { kit: Kit; tank: boolean }) {
  const { pattern, primary: p, secondary: s } = kit;
  switch (pattern) {
    case "stripes":
      return (
        <>
          <rect width="40" height="40" fill={p} />
          {[11, 19, 27].map((x) => (
            <rect key={x} x={x} y="0" width="4" height="40" fill={s} />
          ))}
        </>
      );
    case "hoops":
      return (
        <>
          <rect width="40" height="40" fill={p} />
          {[13, 22, 31].map((y) => (
            <rect key={y} x="0" y={y} width="40" height="4.5" fill={s} />
          ))}
        </>
      );
    case "halves":
      return (
        <>
          <rect width="20" height="40" fill={p} />
          <rect x="20" width="20" height="40" fill={s} />
        </>
      );
    case "sash":
      return (
        <>
          <rect width="40" height="40" fill={p} />
          <path d="M6 0 L14 0 L40 32 L40 42 Z" fill={s} />
        </>
      );
    case "band":
      return (
        <>
          <rect width="40" height="40" fill={p} />
          <rect x="15" width="10" height="40" fill={s} />
        </>
      );
    case "sleeves":
      return (
        <>
          <rect width="40" height="40" fill={p} />
          {!tank && <path d={SLEEVES} fill={s} />}
        </>
      );
    default:
      return <rect width="40" height="40" fill={p} />;
  }
}

export function TeamKit({
  team,
  sport,
  className = "h-6 w-6",
}: {
  team: string;
  sport?: SportGroup;
  className?: string;
}) {
  const clip = useId();
  const kit = kitFor(team);

  if (sport === "tenis" || sport === "combate") {
    return (
      <svg viewBox="0 0 40 40" className={"shrink-0 " + className} aria-hidden>
        <defs>
          <linearGradient id={clip} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={kit.primary} />
            <stop offset="1" stopColor={kit.secondary} />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="19" fill={`url(#${clip})`} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
        <text
          x="20"
          y="21"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="15"
          fontWeight="800"
          fill="#fff"
          style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,0.45)", strokeWidth: 2 }}
        >
          {initialsOf(team)}
        </text>
      </svg>
    );
  }

  const tank = sport === "baloncesto";
  const shape = tank ? TANK : SHIRT;
  // Cuello y ribetes en el color secundario (o en blanco si coincide con el principal)
  const trim = kit.pattern === "plain" || kit.pattern === "sleeves" ? kit.secondary : "#FFFFFF";

  return (
    <svg viewBox="0 0 40 40" className={"shrink-0 drop-shadow " + className} aria-hidden>
      <defs>
        <clipPath id={clip}>
          <path d={shape} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <Pattern kit={kit} tank={tank} />
        {/* Sombra lateral para dar volumen */}
        <rect x="26" width="14" height="40" fill="#000" opacity="0.12" />
      </g>
      {tank ? (
        <path d="M15.5 3 Q20 10 24.5 3" fill="none" stroke={trim} strokeWidth="1.6" />
      ) : (
        <path d="M13 4 Q20 9 27 4" fill="none" stroke={trim} strokeWidth="1.8" />
      )}
      <path d={shape} fill="none" stroke="rgba(2,6,23,0.55)" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}
