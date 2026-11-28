"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/modules/accounts/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    const { error } = await authClient.signIn.email({
      email: String(datos.get("correo")),
      password: String(datos.get("clave")),
    });
    setCargando(false);
    if (error) {
      setError(error.message ?? "No se pudo iniciar sesión");
      return;
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Iniciar sesión</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="correo" type="email" placeholder="Correo" required className="rounded border p-2" />
        <input name="clave" type="password" placeholder="Clave" required className="rounded border p-2" />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={cargando} className="rounded bg-esmeralda p-2 text-noche font-semibold disabled:opacity-50">
          {cargando ? "Entrando..." : "Entrar"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        ¿No tienes cuenta? <Link href="/registro" className="underline">Regístrate</Link>
      </p>
      <p className="mt-2 text-sm"><Link href="/olvide-clave" className="underline">¿Olvidaste tu clave?</Link></p>
    </main>
  );
}
