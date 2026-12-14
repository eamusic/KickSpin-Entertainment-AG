// Sentry en el servidor Node.js (páginas, rutas de API, acciones de servidor).
// Se carga desde src/instrumentation.ts.
import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryBaseOptions,
});
