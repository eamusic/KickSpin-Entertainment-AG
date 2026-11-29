"use client";

import { useState } from "react";
import { authClient } from "@/modules/accounts/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { PasswordInput } from "./PasswordInput";

export function PasswordForm() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (next.length < 10) return setMsg({ ok: false, text: "La contraseña nueva debe tener al menos 10 caracteres" });
    if (next !== again) return setMsg({ ok: false, text: "Las contraseñas nuevas no coinciden" });
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: cur,
        newPassword: next,
        revokeOtherSessions: true,
      });
      if (error) {
        setMsg({ ok: false, text: authErrorMessage(error, "No se pudo cambiar la contraseña") });
        return;
      }
      setCur("");
      setNext("");
      setAgain("");
      setMsg({ ok: true, text: "Contraseña actualizada. Se cerraron tus otras sesiones." });
    } catch {
      setMsg({ ok: false, text: "No se pudo conectar con el servidor. Inténtalo de nuevo." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-sm flex-col gap-3">
      <PasswordInput placeholder="Contraseña actual" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" className="text-sm" />
      <PasswordInput placeholder="Contraseña nueva (mínimo 10)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className="text-sm" />
      <PasswordInput placeholder="Repite la contraseña nueva" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" className="text-sm" />
      <button disabled={busy || !cur || !next} onClick={save} className="self-start rounded-lg bg-esmeralda px-4 py-2 text-sm font-semibold text-noche disabled:opacity-50">
        Cambiar contraseña
      </button>
      {msg && <p className={"text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")}>{msg.text}</p>}
    </div>
  );
}
