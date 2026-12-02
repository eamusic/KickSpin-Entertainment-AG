import { NextResponse } from "next/server";
import { GATE_COOKIE, codeMatches, gateEnabled, gateToken } from "@/lib/demo-gate";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const to = (location: string) => new NextResponse(null, { status: 303, headers: { Location: location } });

export async function POST(req: Request) {
  if (!gateEnabled()) return to("/");

  const form = await req.formData().catch(() => null);
  const code = String(form?.get("code") ?? "");
  const rawNext = String(form?.get("next") ?? "/");
  // Solo rutas internas: evita redirecciones a otros sitios
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\") ? rawNext : "/";

  if (!(await codeMatches(code))) {
    await sleep(800); // frena un poco los intentos repetidos
    return to(`/acceso?error=1&next=${encodeURIComponent(next)}`);
  }

  const res = to(next);
  res.cookies.set(GATE_COOKIE, await gateToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
