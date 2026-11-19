import { pool } from "@/server/db";

export async function checkDatabase(): Promise<boolean> {
  try {
    await pool.query("select 1");
    return true;
  } catch (error) {
    console.error("Fallo al consultar la base de datos", error);
    return false;
  }
}
