"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/modules/accounts/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="rounded border px-3 py-1 text-sm"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Cerrar sesión
    </button>
  );
}
