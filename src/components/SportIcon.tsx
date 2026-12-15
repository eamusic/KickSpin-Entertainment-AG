import type { SportGroup } from "@/lib/sports";

// Iconos propios, trazos simples en currentColor
export function SportIcon({ sport, className = "h-5 w-5" }: { sport: SportGroup; className?: string }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (sport) {
    case "futbol":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5l3.5 2.5-1.3 4h-4.4l-1.3-4z" />
          <path d="M12 3v4.5M15.5 10l4.8-1.5M14.2 14l2.8 4M9.8 14l-2.8 4M8.5 10L3.7 8.5" />
        </svg>
      );
    case "baloncesto":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3v18M5.6 5.6c3 2.6 3 10.2 0 12.8M18.4 5.6c-3 2.6-3 10.2 0 12.8" />
        </svg>
      );
    case "tenis":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M5.5 5.8c3.4 3 3.4 9.4 0 12.4M18.5 5.8c-3.4 3-3.4 9.4 0 12.4" />
        </svg>
      );
    case "futbol-americano":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12" rx="9.5" ry="5.5" transform="rotate(-35 12 12)" />
          <path d="M9.5 14.5l5-5M10.5 11.5l2 2M12 10l2 2M9 13l2 2" />
        </svg>
      );
    case "hockey":
      return (
        <svg {...common}>
          <path d="M6 3l5 13a3 3 0 0 0 2.8 2H19" />
          <ellipse cx="9" cy="19" rx="3" ry="1.3" />
        </svg>
      );
    case "beisbol":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M7 4.5c2 2.2 2 12.8 0 15M17 4.5c-2 2.2-2 12.8 0 15" />
        </svg>
      );
    case "combate":
      return (
        <svg {...common}>
          <path d="M7 10V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6a4 4 0 0 1-4 4h-3a3 3 0 0 1-3-3z" />
          <path d="M7 10h4M9 17v3h6v-3" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
          <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />
        </svg>
      );
  }
}
