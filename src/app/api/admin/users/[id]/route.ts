import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import {
  AdminError,
  adjustBalance,
  banUser,
  unbanUser,
  updateProfile,
} from "@/modules/admin/admin.service";
import { InsufficientFundsError, InvalidAmountError } from "@/modules/wallet/wallet.service";

const ID = /^[A-Za-z0-9_-]{8,64}$/;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 403 });

  const { id } = await params;
  if (!ID.test(id)) return NextResponse.json({ error: "Identificador inválido" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const actor = session.user.id;

  try {
    switch (body?.action) {
      case "update":
        await updateProfile(actor, id, { name: body.name, email: body.email, role: body.role });
        break;
      case "ban":
        await banUser(actor, id, typeof body.reason === "string" ? body.reason : "");
        break;
      case "unban":
        await unbanUser(actor, id);
        break;
      case "adjust":
        await adjustBalance(actor, id, body.direction, Number(body.amount), String(body.reason ?? ""));
        break;
      default:
        return NextResponse.json({ error: "Acción inválida" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (
      error instanceof AdminError ||
      error instanceof InsufficientFundsError ||
      error instanceof InvalidAmountError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
