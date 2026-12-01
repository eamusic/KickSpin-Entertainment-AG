import nodemailer from "nodemailer";

export type MailMessage = { to: string; subject: string; html: string; text: string };

// ÚNICO lugar desde el que sale un correo. Proveedor según MAIL_PROVIDER:
// - "log": escribe el correo en la terminal del servidor (solo desarrollo)
// - "smtp": SMTP (MAIL_HOST, MAIL_PORT, SMTP_USER, SMTP_PASS); también válido en producción
// - "resend": pendiente, será el de producción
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
    });
  }
  return transporter;
}

export async function sendMail(msg: MailMessage) {
  const p = provider();

  if (process.env.NODE_ENV === "production" && p === "log") {
    throw new Error("En producción hay que configurar MAIL_PROVIDER (smtp)");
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

  throw new Error(`Proveedor de correo no disponible: ${p}`);
}

// Para los hooks de Better Auth: no se espera la respuesta (evita revelar tiempos de
// respuesta), y un fallo queda en el registro del servidor, no se silencia.
// Cuando llegue Sentry, este console.error pasa a reportarse allí.
export function queueMail(msg: MailMessage) {
  void sendMail(msg).catch((error) => {
    console.error(`Fallo al enviar correo a ${msg.to}:`, error instanceof Error ? error.message : error);
  });
}
