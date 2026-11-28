import { sessionConfig } from "./session-config";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db } from "../../server/db";
import * as schema from "../../server/db/schema";
import { queueMail } from "../mail/mail.service";
import { renderEmail } from "../mail/templates";

// Roles: "user" = apostador, "admin" = administrador.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    // Activar cuando el envío de correo esté probado: bloquea el inicio de sesión sin verificar
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === "true",
    sendResetPassword: async ({ user, url }) => {
      const mail = renderEmail({
        title: "Restablece tu contraseña",
        paragraphs: [
          "Recibimos una solicitud para cambiar la contraseña de tu cuenta.",
          "Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.",
        ],
        ctaText: "Crear nueva contraseña",
        ctaUrl: url,
      });
      queueMail({ to: user.email, subject: "Restablece tu contraseña · KickSpin", ...mail });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const mail = renderEmail({
        title: "Confirma tu correo",
        paragraphs: [
          `Hola ${user.name}, gracias por registrarte en KickSpin.`,
          "Confirma tu correo para activar todas las funciones de tu cuenta.",
        ],
        ctaText: "Confirmar correo",
        ctaUrl: url,
      });
      queueMail({ to: user.email, subject: "Confirma tu correo · KickSpin", ...mail });
    },
  },
  telemetry: { enabled: false },
  session: sessionConfig,
  trustedOrigins: (process.env.TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  // nextCookies debe ir siempre el último
  plugins: [admin(), nextCookies()],
});
