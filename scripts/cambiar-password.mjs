import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import pg from "pg";

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) {
  console.error("Falta DATABASE_URL en las variables de entorno.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL });

async function run() {
  const email = "web@kickspin.com";
  const newPassword = "KickSpin*2026";

  const client = await pool.connect();
  try {
    // 1. Buscar usuario
    const userRes = await client.query('SELECT id FROM "user" WHERE email = $1', [email]);
    if (userRes.rows.length === 0) {
      console.error(`Usuario con email ${email} no encontrado.`);
      process.exit(1);
    }
    const userId = userRes.rows[0].id;

    // 2. Generar hash de Better Auth
    const hashedPassword = await hashPassword(newPassword);

    // 3. Actualizar o insertar en account
    const accountRes = await client.query(
      'SELECT id FROM account WHERE user_id = $1 AND provider_id = $2',
      [userId, 'credential']
    );

    if (accountRes.rows.length > 0) {
      await client.query(
        'UPDATE account SET password = $1, updated_at = NOW() WHERE user_id = $2 AND provider_id = $3',
        [hashedPassword, userId, 'credential']
      );
      console.log(`Contraseña actualizada exitosamente para ${email} (account actualizada).`);
    } else {
      await client.query(
        `INSERT INTO account (id, account_id, provider_id, user_id, password, created_at, updated_at)
         VALUES (gen_random_uuid()::text, $1, 'credential', $2, $3, NOW(), NOW())`,
        [email, userId, hashedPassword]
      );
      console.log(`Cuenta credential creada y contraseña establecida para ${email}.`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Error al actualizar la contraseña:", err);
  process.exit(1);
});
