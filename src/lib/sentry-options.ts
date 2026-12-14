import type { ErrorEvent } from "@sentry/nextjs";

// Opciones comunes de Sentry para navegador, servidor y edge.
// Sin NEXT_PUBLIC_SENTRY_DSN, Sentry queda apagado (desarrollo local, pruebas).
// El DSN no es secreto (viaja al navegador), pero vive en variables de entorno igualmente.
export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;

export const sentryEnvironment =
  process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development";

// Porcentaje de peticiones con trazas de rendimiento (0 a 1). Bajo por defecto: el plan
// gratuito de Sentry tiene cuota limitada.
export const sentryTracesSampleRate = Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? "0.1");

const SENSITIVE_HEADERS = ["cookie", "authorization", "x-api-key", "set-cookie"];

// Nunca enviar a Sentry cookies de sesión, cabeceras de autenticación ni datos del cuerpo
// de la petición (contraseñas, importes, datos personales).
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    delete event.request.cookies;
    delete event.request.data;
    if (event.request.headers) {
      for (const name of Object.keys(event.request.headers)) {
        if (SENSITIVE_HEADERS.includes(name.toLowerCase())) delete event.request.headers[name];
      }
    }
  }
  if (event.user) {
    // Solo el identificador interno, nunca correo, nombre ni IP
    event.user = event.user.id ? { id: event.user.id } : undefined;
  }
  return event;
}

export const sentryBaseOptions = {
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn),
  environment: sentryEnvironment,
  tracesSampleRate: sentryTracesSampleRate,
  sendDefaultPii: false,
  beforeSend: scrubEvent,
};
