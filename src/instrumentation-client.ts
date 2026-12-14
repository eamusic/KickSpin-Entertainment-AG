// Sentry en el navegador. Next.js carga este archivo antes de que la página sea interactiva.
// Sin grabación de sesiones (Session Replay): en una app de apuestas capturaría saldos y datos personales.
import * as Sentry from "@sentry/nextjs";
import { sentryBaseOptions } from "@/lib/sentry-options";

Sentry.init({
  ...sentryBaseOptions,
});

// Registra las navegaciones del App Router como trazas.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
