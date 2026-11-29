// Cambia la contraseña de una cuenta de Better Auth.
// La contraseña se pide por la terminal, sin mostrarla y sin dejarla en el código ni en el historial.
// Uso: node --env-file=.env scripts/cambiar-password.mjs correo@dominio.com
import { randomUUID } from "node:crypto";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";

const { DATABASE_URL } = process.env;
const email = (process.argv[2] ?? "").trim().toLowerCase();

if (!DATABASE_URL || !email) {
  console.error("Uso: node --env-file=.env scripts/cambiar-password.mjs correo@dominio.com");
  process.exit(1);
}
if (!process.stdin.isTTY) {
  console.error("Este script necesita una terminal interactiva.");
  process.exit(1);
}

function pedirOculto(pregunta) {
  return new Promise((resolve) => {
    process.stdout.write(pregunta);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let valor = "";
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === "\u0003") {
          process.stdout.write("\n");
          process.exit(130);
        }
        if (c === "\r" || c === "\n" || c === "\u0004") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(valor);
        }
        if (c === "\u007f" || c === "\b") valor = valor.slice(0, -1);
        else valor += c;
      }
    };
    stdin.on("data", onData);
  });
}

const nueva = await pedirOculto("Contraseña nueva (mínimo 10 caracteres): ");
if (nueva.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}
const repetida = await pedirOculto("Repite la contraseña: ");
if (nueva !== repetida) {
  console.error("Las contraseñas no coinciden.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 1 });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const u = await client.query('SELECT id FROM "user" WHERE lower(email) = $1', [email]);
  if (u.rowCount === 0) throw new Error("No existe un usuario con ese correo.");
  const userId = u.rows[0].id;
  const hash = await hashPassword(nueva);

  const upd = await client.query(
    "UPDATE account SET password = $1, updated_at = NOW() WHERE user_id = $2 AND provider_id = 'credential'",
    [hash, userId],
  );
  if (upd.rowCount === 0) {
    await client.query(
      "INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at) VALUES ($1, $2, 'credential', $2, $3, NOW(), NOW())",
      [randomUUID(), userId, hash],
    );
  }
  await client.query("DELETE FROM session WHERE user_id = $1", [userId]);
  await client.query("COMMIT");
  console.log("Contraseña actualizada y sesiones cerradas.");
} catch (e) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Error:", e.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
