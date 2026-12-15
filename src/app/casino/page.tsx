import type { Metadata } from "next";
import { getSession } from "@/modules/accounts/session";
import { getWalletSummary } from "@/modules/wallet/wallet.service";
import { mockCasinoEnabled } from "@/modules/casino/mock-provider";
import { GAME_IDS, type GameId } from "@/modules/casino/games/catalog";
import { CasinoLobby } from "@/components/casino/CasinoLobby";

export const metadata: Metadata = { title: "Casino" };

// El vestíbulo es público; jugar exige sesión (lo comprueba también /api/casino/play)
export default async function CasinoPage({
  searchParams,
}: {
  searchParams: Promise<{ juego?: string }>;
}) {
  const { juego } = await searchParams;
  const session = await getSession();
  const wallet = session ? await getWalletSummary(session.user.id, 1) : null;
  const initialGame = GAME_IDS.find((g) => g === juego) as GameId | undefined;

  return (
    <main className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4">
      <CasinoLobby
        loggedIn={!!session}
        enabled={mockCasinoEnabled()}
        initialBalance={wallet?.balance ?? 0}
        currency={wallet?.currency ?? "EUR"}
        initialGame={initialGame}
      />
    </main>
  );
}
