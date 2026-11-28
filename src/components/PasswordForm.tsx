"use client";

import { useState } from "react";
import { authClient } from "@/modules/accounts/auth-client";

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
    const { error } = await authClient.changePassword({
      currentPassword: cur,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error.message ?? "No se pudo cambiar la contraseña" });
      return;
    }
    setCur("");
    setNext("");
    setAgain("");
    setMsg({ ok: true, text: "Contraseña actualizada. Se cerraron tus otras sesiones." });
  }

  return (
    <div className="flex max-w-sm flex-col gap-3">
      <input type="password" placeholder="Contraseña actual" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" className="rounded border p-2 text-sm" />
      <input type="password" placeholder="Contraseña nueva (mínimo 10)" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" className="rounded border p-2 text-sm" />
      <input type="password" placeholder="Repite la contraseña nueva" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" className="rounded border p-2 text-sm" />
      <button disabled={busy || !cur || !next} onClick={save} className="self-start rounded-lg bg-esmeralda px-4 py-2 text-sm font-semibold text-noche disabled:opacity-50">
        Cambiar contraseña
      </button>
      {msg && <p className={"text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")}>{msg.text}</p>}
    </div>
  );
}
