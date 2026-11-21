import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-center">
      <h1 className="mb-3 text-4xl font-extrabold">
        Play Smart, <span className="text-ambar">Bet Fast.</span>
      </h1>
      <p className="mb-8 text-slate-300">Sportsbook y Casino con cuotas claras y pagos al instante.</p>
      <div className="flex justify-center gap-3">
        <Link href="/registro" className="rounded-lg bg-esmeralda px-5 py-2.5 font-semibold text-noche">
          Crear cuenta
        </Link>
        <Link href="/login" className="rounded-lg border px-5 py-2.5 hover:border-esmeralda">
          Iniciar sesión
        </Link>
      </div>
    </main>
  );
}
