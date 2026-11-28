"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { PasswordInput } from "./PasswordInput";

export function RegisterForm() {
  const router = useRouter();
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    setListo(true);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    const clave = String(datos.get("clave") ?? "");
    if (clave.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres.");
      return;
    }
    setCargando(true);
    try {
      const { error } = await authClient.signUp.email({
        name: String(datos.get("nombre") ?? "").trim(),
        email: String(datos.get("correo") ?? "").trim(),
        password: clave,
        callbackURL: "/panel",
      });
      if (error) {
        setError(authErrorMessage(error, "No se pudo crear la cuenta"));
        return;
      }
      router.push("/panel");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <>
      <form method="post" onSubmit={onSubmit} className="flex flex-col gap-3">
        <input name="nombre" placeholder="Nombre" required autoComplete="name" className="rounded border p-2" />
        <input name="correo" type="email" placeholder="Correo" required autoComplete="email" className="rounded border p-2" />
        <PasswordInput name="clave" placeholder="Contraseña (mínimo 10 caracteres)" required minLength={10} autoComplete="new-password" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" required /> Confirmo que soy mayor de 18 años
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <button
          disabled={!listo || cargando}
          className="rounded-lg bg-esmeralda p-2 font-semibold text-noche disabled:opacity-50"
        >
          {!listo ? "Cargando..." : cargando ? "Creando..." : "Registrarme"}
        </button>
      </form>
      {!listo && (
        <p className="mt-3 text-xs text-slate-400">
          Si el botón sigue en «Cargando...», tu navegador o una extensión está bloqueando la página. Prueba con un
          navegador actualizado o desactiva el bloqueador para este sitio.
        </p>
      )}
    </>
  );
}
