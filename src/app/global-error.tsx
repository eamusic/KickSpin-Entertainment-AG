"use client";

// Reemplaza al layout raíz cuando este falla. No recibe los estilos globales ni Tailwind,
// por eso los estilos van en línea con los colores de la marca.
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const digest =
    typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : undefined;

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#020617",
          color: "#f1f5f9",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <title>Error · KickSpin</title>
        <main style={{ maxWidth: 480, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: "0 0 12px" }}>Algo salió mal</h1>
          <p style={{ color: "#94a3b8", margin: "0 0 24px" }}>
            Hemos registrado el error y lo revisaremos. Prueba de nuevo en unos momentos.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              background: "#10B981",
              color: "#020617",
              border: 0,
              borderRadius: 8,
              padding: "10px 20px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
          {digest && (
            <p style={{ color: "#64748b", fontSize: 12, marginTop: 24 }}>
              Código del error: <code>{digest}</code>
            </p>
          )}
          <p style={{ color: "#64748b", fontSize: 12, marginTop: 32 }}>+18 | Juega con responsabilidad</p>
        </main>
      </body>
    </html>
  );
}
