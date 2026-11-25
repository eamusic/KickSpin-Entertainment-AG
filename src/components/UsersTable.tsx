"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/money";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
  banReason: string | null;
  emailVerified: boolean;
  createdLabel: string;
  balance: number;
};

const ROLE_LABEL: Record<string, string> = { user: "Apostador", admin: "Administrador" };

export function UsersTable({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", email: "", role: "user" });
  const [showNew, setShowNew] = useState(false);
  const [nuevo, setNuevo] = useState({ name: "", email: "", password: "", role: "user" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body: object, ok: string) {
    setBusy(true);
    setMsg(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error ?? "Error");
      return false;
    }
    setMsg(ok);
    router.refresh();
    return true;
  }

  function startEdit(u: UserRow) {
    setEditing(u.id);
    setDraft({ name: u.name, email: u.email, role: u.role });
  }

  async function saveEdit(u: UserRow) {
    const done = await call(
      `/api/admin/users/${u.id}`,
      "PATCH",
      { action: "update", name: draft.name, email: draft.email, role: draft.role },
      "Usuario actualizado.",
    );
    if (done) setEditing(null);
  }

  async function toggleBan(u: UserRow) {
    if (u.banned) {
      if (!window.confirm(`¿Reactivar a ${u.name}?`)) return;
      await call(`/api/admin/users/${u.id}`, "PATCH", { action: "unban" }, "Usuario reactivado.");
      return;
    }
    const reason = window.prompt(`Bloquear a ${u.name}. Motivo (opcional):`);
    if (reason === null) return;
    await call(`/api/admin/users/${u.id}`, "PATCH", { action: "ban", reason }, "Usuario bloqueado y sesiones cerradas.");
  }

  async function adjust(u: UserRow) {
    const raw = window.prompt(
      `Ajustar saldo de ${u.name} (en €).\nPositivo suma, negativo resta. Ejemplo: 25 o -10`,
    );
    if (raw === null) return;
    const value = Number(raw.replace(",", "."));
    if (!Number.isFinite(value) || value === 0) {
      setMsg("Monto inválido");
      return;
    }
    const reason = window.prompt("Motivo del ajuste (obligatorio):");
    if (!reason) return;
    const label = value > 0 ? "SUMAR" : "RESTAR";
    if (!window.confirm(`${label} ${Math.abs(value).toFixed(2)} € a ${u.name}.\nMotivo: ${reason}\n\n¿Confirmas?`)) return;
    await call(
      `/api/admin/users/${u.id}`,
      "PATCH",
      {
        action: "adjust",
        direction: value > 0 ? "credit" : "debit",
        amount: Math.round(Math.abs(value) * 100),
        reason,
      },
      "Saldo ajustado.",
    );
  }

  async function createUser() {
    const done = await call("/api/admin/users", "POST", nuevo, "Usuario creado.");
    if (done) {
      setNuevo({ name: "", email: "", password: "", role: "user" });
      setShowNew(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => setShowNew((v) => !v)}
          className="rounded-lg bg-esmeralda px-3 py-1.5 text-sm font-semibold text-noche"
        >
          {showNew ? "Cerrar" : "Nuevo usuario"}
        </button>
        {msg && <p className="text-sm text-slate-300">{msg}</p>}
      </div>

      {showNew && (
        <div className="grid gap-2 rounded-xl border bg-pizarra p-3 sm:grid-cols-2">
          <input placeholder="Nombre" value={nuevo.name} onChange={(e) => setNuevo({ ...nuevo, name: e.target.value })} className="rounded border p-2 text-sm" />
          <input placeholder="Correo" type="email" value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} className="rounded border p-2 text-sm" />
          <input placeholder="Contraseña (mínimo 10)" type="password" value={nuevo.password} onChange={(e) => setNuevo({ ...nuevo, password: e.target.value })} className="rounded border p-2 text-sm" />
          <select value={nuevo.role} onChange={(e) => setNuevo({ ...nuevo, role: e.target.value })} className="rounded border bg-noche p-2 text-sm">
            <option value="user">Apostador</option>
            <option value="admin">Administrador</option>
          </select>
          <button disabled={busy} onClick={createUser} className="rounded-lg bg-esmeralda px-3 py-2 text-sm font-semibold text-noche disabled:opacity-50 sm:col-span-2">
            Crear usuario
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border bg-pizarra">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Nombre</th>
              <th className="p-2">Correo</th>
              <th className="p-2">Rol</th>
              <th className="p-2">Estado</th>
              <th className="p-2">Saldo</th>
              <th className="p-2">Alta</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isEditing = editing === u.id;
              const isMe = u.id === currentUserId;
              return (
                <tr key={u.id} className="border-b align-top last:border-b-0">
                  <td className="p-2">
                    {isEditing ? (
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-36 rounded border p-1" />
                    ) : (
                      <>
                        {u.name} {isMe && <span className="text-xs text-slate-400">(tú)</span>}
                      </>
                    )}
                  </td>
                  <td className="p-2">
                    {isEditing ? (
                      <input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="w-48 rounded border p-1" />
                    ) : (
                      <>
                        {u.email}
                        {!u.emailVerified && <span className="ml-1 text-xs text-ambar" title="Correo sin verificar">●</span>}
                      </>
                    )}
                  </td>
                  <td className="p-2">
                    {isEditing ? (
                      <select value={draft.role} disabled={isMe} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className="rounded border bg-noche p-1">
                        <option value="user">Apostador</option>
                        <option value="admin">Administrador</option>
                      </select>
                    ) : (
                      ROLE_LABEL[u.role] ?? u.role
                    )}
                  </td>
                  <td className="p-2">
                    {u.banned ? (
                      <span className="text-red-400" title={u.banReason ?? ""}>Bloqueado</span>
                    ) : (
                      <span className="text-esmeralda">Activo</span>
                    )}
                  </td>
                  <td className="p-2 font-mono tabular-nums">{formatMoney(u.balance)}</td>
                  <td className="p-2 text-xs text-slate-400">{u.createdLabel}</td>
                  <td className="p-2">
                    <div className="flex flex-wrap gap-1">
                      {isEditing ? (
                        <>
                          <button disabled={busy} onClick={() => saveEdit(u)} className="rounded bg-esmeralda px-2 py-1 text-xs font-semibold text-noche disabled:opacity-50">Guardar</button>
                          <button onClick={() => setEditing(null)} className="rounded border px-2 py-1 text-xs">Cancelar</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(u)} className="rounded border px-2 py-1 text-xs hover:border-esmeralda">Editar</button>
                          <button disabled={busy || isMe} onClick={() => toggleBan(u)} className="rounded border px-2 py-1 text-xs hover:border-esmeralda disabled:opacity-40">
                            {u.banned ? "Activar" : "Bloquear"}
                          </button>
                          <button disabled={busy} onClick={() => adjust(u)} className="rounded border px-2 py-1 text-xs hover:border-esmeralda disabled:opacity-50">Ajustar saldo</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {users.length === 0 && (
              <tr>
                <td colSpan={7} className="p-4 text-slate-400">Sin resultados.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">● correo sin verificar. Saldo en euros. Los usuarios no se eliminan: se bloquean.</p>
    </div>
  );
}
