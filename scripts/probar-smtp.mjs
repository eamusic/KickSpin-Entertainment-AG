import nodemailer from "nodemailer";

const { SMTP_USER, SMTP_PASS, MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_FROM } = process.env;
const port = Number(MAIL_PORT ?? 587);
const mode = (MAIL_SECURE ?? (port === 465 ? "SSL" : "STARTTLS")).toUpperCase();

if (!MAIL_HOST || !SMTP_USER || !SMTP_PASS) {
  console.error("Faltan MAIL_HOST, SMTP_USER o SMTP_PASS en el .env");
  process.exit(1);
}

const t = nodemailer.createTransport({
  host: MAIL_HOST,
  port,
  secure: mode === "SSL",
  requireTLS: mode === "STARTTLS",
  auth: { user: SMTP_USER, pass: SMTP_PASS },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

console.log(`Probando ${MAIL_HOST}:${port} (${mode}) como ${SMTP_USER}...`);
try {
  await t.verify();
  console.log("Conexión y credenciales correctas.");
  const to = process.argv[2];
  if (to) {
    const info = await t.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to,
      subject: "Prueba SMTP · KickSpin",
      text: "Correo de prueba del entorno de desarrollo.",
    });
    console.log("Enviado:", info.messageId);
  }
} catch (e) {
  console.error("Fallo:", e.code ?? "", e.message);
  process.exit(1);
}
