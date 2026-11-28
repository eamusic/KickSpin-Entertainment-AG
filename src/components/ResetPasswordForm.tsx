"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { PasswordInput } from "./PasswordInput";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    try {
      const { error } = await authClient.resetPassword({
        newPassword: String(datos.get("clave") ?? ""),
        token,
      });
      if (error) {
        setError(authErrorMessage(error, "No se pudo cambiar la contraseña"));
        return;
      }
      router.push("/login");
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-3">
      <PasswordInput name="clave" placeholder="Nueva contraseña (mínimo 10 caracteres)" minLength={10} required autoComplete="new-password" />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <button disabled={cargando} className="rounded-lg bg-esmeralda p-2 font-semibold text-noche disabled:opacity-50">
        {cargando ? "Guardando..." : "Guardar contraseña"}
      </button>
    </form>
  );
}
