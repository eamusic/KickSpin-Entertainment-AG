"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { PasswordInput } from "./PasswordInput";

export function LoginForm() {
  const router = useRouter();
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  // El botón solo se activa cuando el JavaScript del navegador ya está funcionando
  useEffect(() => {
    setListo(true);
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    try {
      const { error } = await authClient.signIn.email({
        email: String(datos.get("correo") ?? "").trim(),
        password: String(datos.get("clave") ?? ""),
        // Sin marcar: la sesión se cierra al cerrar el navegador
        rememberMe: datos.get("recordar") === "on",
      });
      if (error) {
        setError(authErrorMessage(error, "No se pudo iniciar sesión"));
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
      {/* method="post": aunque algo evitara el JavaScript, los datos nunca irían en la dirección */}
      <form method="post" onSubmit={onSubmit} className="flex flex-col gap-3">
        <input
          name="correo"
          type="email"
          placeholder="Correo"
          required
          autoComplete="username"
          className="rounded border p-2"
        />
        <PasswordInput name="clave" placeholder="Contraseña" required autoComplete="current-password" />
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input name="recordar" type="checkbox" /> Mantener la sesión iniciada en este equipo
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
          {!listo ? "Cargando..." : cargando ? "Entrando..." : "Entrar"}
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
