import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/server/db";
import { auth } from "../accounts/auth";
import { recordAdminAction } from "../audit/audit.service";
import { credit, debit } from "../wallet/wallet.service";
import {
  casinoOverview,
  dashboardStats,
  deleteSessions,
  getUserRow,
  listAudit,
  listTickets,
  listUsers,
  setBanRow,
  updateUserRow,
  type UserValues,
} from "./admin.repository";

export class AdminError extends Error {}

const ROLES = ["user", "admin"] as const;
type Role = (typeof ROLES)[number];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_ADJUST = 10_000_000; // €100.000 por ajuste (centavos)

function isUniqueViolation(e: unknown) {
  const x = e as { code?: string; cause?: { code?: string } };
  return x?.code === "23505" || x?.cause?.code === "23505";
}

export const getDashboard = dashboardStats;
export const searchUsers = (q: string) => listUsers(q, 100);
export const getCasinoOverview = casinoOverview;
export const getAudit = (limit = 100) => listAudit(limit);
export const getTickets = (status: string | null) => listTickets(status, 100);

export async function createUserAccount(
  actorId: string,
  input: { name?: unknown; email?: unknown; password?: unknown; role?: unknown },
) {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim().toLowerCase();
  const password = String(input.password ?? "");
  const role = String(input.role ?? "user");

  if (name.length < 2 || name.length > 80) throw new AdminError("El nombre debe tener entre 2 y 80 caracteres");
  if (!EMAIL.test(email) || email.length > 120) throw new AdminError("Correo inválido");
  if (password.length < 10 || password.length > 128) throw new AdminError("La contraseña debe tener entre 10 y 128 caracteres");
  if (!ROLES.includes(role as Role)) throw new AdminError("Rol inválido");

  let id: string;
  try {
    const res = await auth.api.createUser({
      body: { email, password, name, role: role as Role },
      headers: await headers(),
    });
    id = res.user.id;
  } catch (e) {
    throw new AdminError(e instanceof Error && e.message ? e.message : "No se pudo crear el usuario");
  }

  await db.transaction((tx) =>
    recordAdminAction(tx, { actor: actorId, action: "user_create", targetId: id, details: { email, role } }),
  );
  return id;
}

export async function updateProfile(
  actorId: string,
  targetId: string,
  input: { name?: unknown; email?: unknown; role?: unknown },
) {
  const values: UserValues = {};

  if (input.name !== undefined) {
    const name = String(input.name).trim();
    if (name.length < 2 || name.length > 80) throw new AdminError("El nombre debe tener entre 2 y 80 caracteres");
    values.name = name;
  }
  if (input.email !== undefined) {
    const email = String(input.email).trim().toLowerCase();
    if (!EMAIL.test(email) || email.length > 120) throw new AdminError("Correo inválido");
    values.email = email;
  }
  if (input.role !== undefined) {
    const role = String(input.role);
    if (!ROLES.includes(role as Role)) throw new AdminError("Rol inválido");
    if (targetId === actorId && role !== "admin") {
      throw new AdminError("No puedes quitarte a ti mismo el rol de administrador");
    }
    values.role = role;
  }
  if (Object.keys(values).length === 0) throw new AdminError("No hay cambios que guardar");

  await db.transaction(async (tx) => {
    const current = await getUserRow(tx, targetId);
    if (!current) throw new AdminError("Usuario inexistente");
    // Si cambia el correo, hay que volver a verificarlo
    if (values.email && values.email !== current.email) values.emailVerified = false;

    try {
      await updateUserRow(tx, targetId, values);
    } catch (e) {
      if (isUniqueViolation(e)) throw new AdminError("Ese correo ya está registrado");
      throw e;
    }
    await recordAdminAction(tx, {
      actor: actorId,
      action: "user_update",
      targetId,
      details: {
        before: { name: current.name, email: current.email, role: current.role },
        after: values,
      },
    });
  });
}

export async function banUser(actorId: string, targetId: string, reason: string) {
  if (targetId === actorId) throw new AdminError("No puedes bloquearte a ti mismo");
  const why = reason.trim().slice(0, 200) || null;

  await db.transaction(async (tx) => {
    const current = await getUserRow(tx, targetId);
    if (!current) throw new AdminError("Usuario inexistente");
    await setBanRow(tx, targetId, true, why);
    await deleteSessions(tx, targetId); // se cierran todas sus sesiones
    await recordAdminAction(tx, { actor: actorId, action: "user_ban", targetId, details: { reason: why } });
  });
}

export async function unbanUser(actorId: string, targetId: string) {
  await db.transaction(async (tx) => {
    const current = await getUserRow(tx, targetId);
    if (!current) throw new AdminError("Usuario inexistente");
    await setBanRow(tx, targetId, false, null);
    await recordAdminAction(tx, { actor: actorId, action: "user_unban", targetId });
  });
}

// El saldo nunca se edita: se ajusta con un movimiento del libro, con motivo y auditoría
export async function adjustBalance(
  actorId: string,
  targetId: string,
  direction: unknown,
  amountCents: number,
  reason: string,
) {
  if (direction !== "credit" && direction !== "debit") throw new AdminError("Tipo de ajuste inválido");
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || amountCents > MAX_ADJUST) {
    throw new AdminError("El monto debe estar entre €0,01 y €100.000");
  }
  const why = reason.trim().slice(0, 200);
  if (why.length < 3) throw new AdminError("Indica el motivo del ajuste (mínimo 3 caracteres)");

  await db.transaction(async (tx) => {
    const current = await getUserRow(tx, targetId);
    if (!current) throw new AdminError("Usuario inexistente");

    const base = {
      userId: targetId,
      amount: amountCents,
      reference: `adj:${randomUUID()}`,
      meta: { reason: why, by: actorId },
      tx,
    };
    if (direction === "credit") await credit({ ...base, type: "adjustment_credit" });
    else await debit({ ...base, type: "adjustment_debit" });

    await recordAdminAction(tx, {
      actor: actorId,
      action: "balance_adjust",
      targetId,
      details: { direction, amountCents, reason: why },
    });
  });
}
