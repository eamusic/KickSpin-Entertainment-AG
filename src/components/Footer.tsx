import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-8 border-t bg-noche px-4 py-6 text-center text-xs text-slate-400">
      <p className="mb-1 italic">“The Ultimate Spin, The Sharpest Odds.”</p>
      <p>+18 | Juega con responsabilidad | KickSpin Entertainment</p>
      <p className="mt-1"><Link href="/juego-responsable" className="underline">Límites y autoexclusión</Link></p>
    </footer>
  );
}
