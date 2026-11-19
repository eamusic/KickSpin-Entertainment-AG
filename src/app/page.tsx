import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-3xl font-bold">KickSpin</h1>
      <div className="flex gap-4">
        <Link href="/login" className="underline">Iniciar sesión</Link>
        <Link href="/registro" className="underline">Registrarme</Link>
      </div>
    </main>
  );
}
