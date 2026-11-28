"use client";

import { useState } from "react";
import { authClient } from "@/modules/accounts/auth-client";

export function ResendVerification({ email }: { email: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      disabled={hecho}
      className="ml-2 underline disabled:opacity-50"
      onClick={async () => {
        await authClient.sendVerificationEmail({ email, callbackURL: "/panel" });
        setHecho(true);
      }}
    >
      {hecho ? "Enviado" : "Reenviar correo"}
    </button>
  );
}
