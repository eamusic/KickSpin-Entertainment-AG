import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { AdminError, createUserAccount } from "@/modules/admin/admin.service";

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const body = await req.json().catch(() => null);
  try {
    const id = await createUserAccount(session.user.id, {
      name: body?.name,
      email: body?.email,
      password: body?.password,
      role: body?.role,
    });
    return NextResponse.json({ id });
  } catch (error) {
    if (error instanceof AdminError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error; // Un error inesperado no se silencia
  }
}
