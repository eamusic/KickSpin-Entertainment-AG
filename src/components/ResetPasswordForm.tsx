"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const datos = new FormData(e.currentTarget);
    setCargando(true);
    const { error } = await authClient.resetPassword({
      newPassword: String(datos.get("clave")),
      token,
    });
    setCargando(false);
    if (error) {
      setError(error.message ?? "No se pudo cambiar la contraseña");
      return;
    }
    router.push("/login");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input name="clave" type="password" placeholder="Nueva contraseña (mínimo 10 caracteres)" minLength={10} required className="rounded border p-2" />
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button disabled={cargando} className="rounded bg-esmeralda p-2 text-noche font-semibold disabled:opacity-50">
        {cargando ? "Guardando..." : "Guardar contraseña"}
      </button>
    </form>
  );
}
