// Oculta direcciones de correo en textos que salen de la app (errores, registros, Sentry).
// Conserva el dominio, útil para diagnosticar ("rechazado por gmail.com"), pero no la persona.
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;

export function redactEmails(text: string): string {
  return text.replace(EMAIL, "[correo]@$1");
}
