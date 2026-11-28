"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";

export function ProfileForm({ name }: { name: string }) {
  const router = useRouter();
  const [value, setValue] = useState(name);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const clean = value.trim();
    if (clean.length < 2 || clean.length > 80) {
      setMsg({ ok: false, text: "El nombre debe tener entre 2 y 80 caracteres" });
      return;
    }
    setBusy(true);
    setMsg(null);
    const { error } = await authClient.updateUser({ name: clean });
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error.message ?? "No se pudo guardar" });
      return;
    }
    setMsg({ ok: true, text: "Nombre actualizado." });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Nombre
        <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} className="rounded border p-2" />
      </label>
      <button disabled={busy} onClick={save} className="self-start rounded-lg bg-esmeralda px-4 py-2 text-sm font-semibold text-noche disabled:opacity-50">
        Guardar
      </button>
      {msg && <p className={"text-sm " + (msg.ok ? "text-esmeralda" : "text-red-400")}>{msg.text}</p>}
    </div>
  );
}
