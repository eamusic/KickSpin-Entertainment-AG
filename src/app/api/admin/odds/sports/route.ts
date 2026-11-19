import { NextResponse } from "next/server";
import { getAdminSession } from "@/modules/accounts/session";
import { fetchSports, OddsConfigError, OddsProviderError } from "@/modules/sportsbook/odds-provider";

export async function GET() {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }
  try {
    const sports = await fetchSports();
    return NextResponse.json(
      sports.filter((s) => s.active).map((s) => ({ key: s.key, title: s.title, group: s.group })),
    );
  } catch (error) {
    if (error instanceof OddsConfigError || error instanceof OddsProviderError) {
      return NextResponse.json({ error: error.message }, { status: 502 });
    }
    throw error;
  }
}
