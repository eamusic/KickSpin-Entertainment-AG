import * as Sentry from "@sentry/nextjs";
import nodemailer from "nodemailer";
import { redactEmails } from "@/lib/redact";

export type MailMessage = { to: string; subject: string; html: string; text: string };

// ÚNICO lugar desde el que sale un correo. Proveedor según MAIL_PROVIDER:
// - "log": escribe el correo en la terminal del servidor (solo desarrollo)
// - "smtp": SMTP (MAIL_HOST, MAIL_PORT, SMTP_USER, SMTP_PASS). Railway lo bloquea en los
//   planes Free, Trial y Hobby: allí usar "resend"
// - "resend": API HTTPS de Resend (RESEND_API_KEY, MAIL_FROM). Funciona en cualquier plan
function provider() {
  return process.env.MAIL_PROVIDER ?? "log";
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function smtp() {
  if (!transporter) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!user || !pass) throw new Error("Faltan SMTP_USER o SMTP_PASS en las variables de entorno");
    const port = Number(process.env.MAIL_PORT ?? "465");
    transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST ?? "mboxhosting.com",
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return transporter;
}

// Resend responde { statusCode, name, message }. Si no es JSON, se usa el texto recortado.
function describeResendError(body: string): string {
  let text = body;
  try {
    const parsed = JSON.parse(body) as { name?: unknown; message?: unknown };
    const name = typeof parsed.name === "string" ? parsed.name : "";
    const message = typeof parsed.message === "string" ? parsed.message : "";
    if (name || message) text = [name, message].filter(Boolean).join(": ");
  } catch {
    // No es JSON: se queda el texto tal cual, ya recortado y sin correos
  }
  return redactEmails(text.slice(0, 300));
}

async function sendWithResend(msg: MailMessage) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key) throw new Error("Falta RESEND_API_KEY en las variables de entorno");
  if (!from) throw new Error("Falta MAIL_FROM (por ejemplo: KickSpin <onboarding@resend.dev>)");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    // Se informa el estado y el error de Resend, nunca la clave ni direcciones de correo
    // (Resend puede citar el destinatario en el mensaje de validación)
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend respondió ${res.status}: ${describeResendError(detail)}`);
  }
}

export async function sendMail(msg: MailMessage) {
  const p = provider();

  if (process.env.NODE_ENV === "production" && p === "log") {
    throw new Error("En producción hay que configurar MAIL_PROVIDER (resend o smtp)");
  }

  if (p === "log") {
    console.log(`\n--- CORREO (modo log) ---\nPara: ${msg.to}\nAsunto: ${msg.subject}\n${msg.text}\n--- fin ---\n`);
    return;
  }

  if (p === "smtp") {
    const from = process.env.MAIL_FROM || `KickSpin <${process.env.SMTP_USER}>`;
    await smtp().sendMail({ from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
    return;
  }

  if (p === "resend") {
    await sendWithResend(msg);
    return;
  }

  throw new Error(`Proveedor de correo no disponible: ${p}`);
}

// Para los hooks de Better Auth: no se espera la respuesta (evita revelar tiempos de
// respuesta). Un fallo queda en el registro del servidor y se reporta a Sentry, sin el
// destinatario ni el contenido (llevan datos personales y enlaces de restablecimiento).
// El registro tampoco lleva la dirección: Sentry guarda los mensajes de consola como migas.
export function queueMail(msg: MailMessage) {
  void sendMail(msg).catch((error) => {
    const reason = redactEmails(error instanceof Error ? error.message : String(error));
    console.error(`Fallo al enviar correo (${redactEmails(msg.to)}): ${reason}`);
    Sentry.captureException(error, {
      tags: { module: "mail", mail_provider: provider() },
    });
  });
}
