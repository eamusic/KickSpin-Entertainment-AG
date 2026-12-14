import * as Sentry from "@sentry/nextjs";

// Next.js llama a register() una vez al arrancar cada servidor.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Errores de páginas, rutas de API, acciones de servidor y proxy.
export const onRequestError = Sentry.captureRequestError;
