"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/modules/accounts/auth-client";

export default function OlvideClavePage() {
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    await authClient.requestPasswordReset({
      email: String(datos.get("correo")),
      redirectTo: "/restablecer-clave",
    });
    setCargando(false);
    // Siempre el mismo mensaje: no se revela si el correo existe
    setEnviado(true);
  }

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">Recuperar contraseña</h1>
      {enviado ? (
        <p className="text-sm">Si ese correo está registrado, te enviamos un enlace para crear una contraseña nueva.</p>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <input name="correo" type="email" placeholder="Tu correo" required className="rounded border p-2" />
          <button disabled={cargando} className="rounded bg-esmeralda p-2 text-noche font-semibold disabled:opacity-50">
            {cargando ? "Enviando..." : "Enviar enlace"}
          </button>
        </form>
      )}
      <p className="mt-4 text-sm"><Link href="/login" className="underline">Volver a iniciar sesión</Link></p>
    </main>
  );
}
