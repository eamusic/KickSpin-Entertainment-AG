import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";
import { redactEmails } from "@/lib/redact";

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
  // Los mensajes de error de terceros (Resend, SMTP, Better Auth) pueden citar direcciones
  if (event.message) event.message = redactEmails(event.message);
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) exception.value = redactEmails(exception.value);
  }
  if (event.breadcrumbs) {
    event.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb);
  }
  return event;
}

// Las migas guardan, entre otras cosas, los mensajes de consola previos al error.
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  if (breadcrumb.message) breadcrumb.message = redactEmails(breadcrumb.message);
  if (breadcrumb.data) {
    for (const [key, value] of Object.entries(breadcrumb.data)) {
      if (typeof value === "string") {
        breadcrumb.data[key] = redactEmails(value);
      } else if (Array.isArray(value)) {
        breadcrumb.data[key] = value.map((item) => (typeof item === "string" ? redactEmails(item) : item));
      }
    }
  }
  return breadcrumb;
}

export const sentryBaseOptions = {
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn),
  environment: sentryEnvironment,
  tracesSampleRate: sentryTracesSampleRate,
  sendDefaultPii: false,
  beforeSend: scrubEvent,
  beforeBreadcrumb: scrubBreadcrumb,
};
