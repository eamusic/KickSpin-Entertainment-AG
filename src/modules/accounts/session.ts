import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireUser();
  if (session.user.role !== "admin") redirect("/panel");
  return session;
}

// Para rutas de API: devuelve la sesión solo si es administrador
export async function getAdminSession() {
  const session = await getSession();
  return session?.user.role === "admin" ? session : null;
}
