import { NextResponse } from "next/server";
import { checkDatabase } from "@/modules/system/health.service";

export async function GET() {
  const dbUp = await checkDatabase();
  return NextResponse.json(
    { ok: dbUp, db: dbUp ? "up" : "down" },
    { status: dbUp ? 200 : 503 },
  );
}
