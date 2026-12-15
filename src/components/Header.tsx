import Image from "next/image";
import Link from "next/link";
import { getSession } from "@/modules/accounts/session";
import { getWalletSummary } from "@/modules/wallet/wallet.service";
import { formatMoney } from "@/lib/money";
import { SignOutButton } from "./SignOutButton";

const NAV = [
  { href: "/", label: "Deportes" },
  { href: "/casino", label: "Casino" },
];

export async function Header() {
  const session = await getSession();
  const wallet = session ? await getWalletSummary(session.user.id, 1) : null;

  return (
    <header className="sticky top-0 z-30 border-b-2 border-b-esmeralda bg-noche">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/kickspin-isotipo.svg" alt="KickSpin" width={40} height={40} priority />
          <span className="leading-none">
            <span className="block font-display text-xl font-extrabold tracking-tight text-white">
              KICK<span className="text-ambar">SPIN</span>
            </span>
            <span className="block text-[9px] font-bold tracking-[0.4em] text-esmeralda">
              ENTERTAINMENT
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 text-sm font-medium">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 hover:bg-pizarra hover:text-esmeralda"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
          {session && wallet ? (
            <>
              <Link href="/apuestas" className="hover:text-esmeralda">Mis apuestas</Link>
              <Link href="/panel" className="hover:text-esmeralda">Panel</Link>
              {session.user.role === "admin" && (
                <Link href="/admin" className="text-ambar hover:text-amber-300">Admin</Link>
              )}
              <Link
                href="/panel"
                className="rounded-full border px-3 py-1 font-mono tabular-nums text-esmeralda"
              >
                {formatMoney(wallet.balance, wallet.currency)}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-esmeralda">Entrar</Link>
              <Link
                href="/registro"
                className="rounded-lg bg-esmeralda px-3 py-1.5 font-semibold text-noche"
              >
                Registrarme
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
