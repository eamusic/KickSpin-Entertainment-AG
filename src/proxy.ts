import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateEnabled, gateToken } from "@/lib/demo-gate";

// Next.js exige una URL absoluta al redirigir desde el proxy. Detrás de Railway,
// request.url puede traer el host interno, así que se reconstruye el origen público
// con las cabeceras que envía el proxy de Railway.
function publicOrigin(req: NextRequest) {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host;
  const proto = (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "")).split(",")[0].trim();
  return `${proto}://${host.split(",")[0].trim()}`;
}

export async function proxy(req: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();

  if (req.cookies.get(GATE_COOKIE)?.value === (await gateToken())) {
    return NextResponse.next();
  }

  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    return Response.json({ error: "Acceso restringido" }, { status: 401 });
  }
  const to = new URL(`/acceso?next=${encodeURIComponent(pathname + search)}`, publicOrigin(req));
  return NextResponse.redirect(to, 307);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|acceso|api/acceso|api/health|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)",
  ],
};
