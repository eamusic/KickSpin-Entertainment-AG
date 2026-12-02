import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateEnabled, gateToken } from "@/lib/demo-gate";

export async function proxy(req: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();

  if (req.cookies.get(GATE_COOKIE)?.value === (await gateToken())) {
    return NextResponse.next();
  }

  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    return Response.json({ error: "Acceso restringido" }, { status: 401 });
  }
  // Location relativa: detrás de Railway el host interno no es el público
  return new NextResponse(null, {
    status: 307,
    headers: { Location: `/acceso?next=${encodeURIComponent(pathname + search)}` },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|acceso|api/acceso|api/health|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?)$).*)",
  ],
};
