"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/modules/accounts/auth-client";

export default function RegistroPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    const { error } = await authClient.signUp.email({
      name: String(datos.get("nombre")),
      email: String(datos.get("correo")),
      password: String(datos.get("clave")),
      callbackURL: "/panel",
    });
    setCargando(false);
    if (error) {
      setError(error.message ?? "No se pudo crear la cuenta");
      return;
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Crear cuenta</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="nombre" placeholder="Nombre" required className="rounded border p-2" />
        <input name="correo" type="email" placeholder="Correo" required className="rounded border p-2" />
        <input name="clave" type="password" placeholder="Clave (mínimo 10 caracteres)" minLength={10} required className="rounded border p-2" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" required /> Confirmo que soy mayor de 18 años
        </label>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={cargando} className="rounded bg-esmeralda p-2 text-noche font-semibold disabled:opacity-50">
          {cargando ? "Creando..." : "Registrarme"}
        </button>
      </form>
      <p className="mt-4 text-sm">
        ¿Ya tienes cuenta? <Link href="/login" className="underline">Inicia sesión</Link>
      </p>
    </main>
  );
}
