// Sentry en el runtime edge (src/proxy.ts y rutas marcadas como edge).
// Se carga desde src/instrumentation.ts.
import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryBaseOptions,
});
