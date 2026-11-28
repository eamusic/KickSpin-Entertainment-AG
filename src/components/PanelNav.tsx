"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/panel", label: "Resumen", exact: true },
  { href: "/panel/perfil", label: "Perfil" },
  { href: "/panel/apuestas", label: "Mis apuestas" },
  { href: "/panel/billetera", label: "Billetera" },
  { href: "/panel/seguridad", label: "Seguridad" },
  { href: "/panel/limites", label: "Límites" },
  { href: "/panel/verificacion", label: "Verificación" },
];

export function PanelNav() {
  const pathname = usePathname();
  return (
    <nav className="flex w-full max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-xl border bg-pizarra p-2 text-sm sm:sticky sm:top-24 sm:flex-col sm:overflow-visible">
      <p className="hidden px-2 py-1 text-xs font-bold tracking-widest text-slate-400 sm:block">MI CUENTA</p>
      {ITEMS.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              "shrink-0 whitespace-nowrap rounded-lg px-3 py-2 " +
              (active ? "bg-esmeralda font-semibold text-noche" : "hover:bg-noche hover:text-esmeralda")
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
