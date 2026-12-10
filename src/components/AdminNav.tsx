"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Resumen", exact: true },
  { href: "/admin/usuarios", label: "Usuarios" },
  { href: "/admin/apuestas", label: "Apuestas" },
  { href: "/admin/liquidacion", label: "Liquidación" },
  { href: "/admin/cuotas", label: "Cuotas" },
  { href: "/admin/solicitudes", label: "Solicitudes" },
  { href: "/admin/divisas", label: "Divisas" },
  { href: "/admin/casino", label: "Casino" },
  { href: "/admin/auditoria", label: "Auditoría" },
  { href: "/admin/configuracion", label: "Configuración" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="flex w-full max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-xl border bg-pizarra p-2 text-sm sm:sticky sm:top-24 sm:flex-col sm:overflow-visible">
      <p className="hidden px-2 py-1 text-xs font-bold tracking-widest text-slate-400 sm:block">ADMINISTRACIÓN</p>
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
