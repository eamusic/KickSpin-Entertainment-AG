// Caducidad por inactividad: la sesión se renueva mientras se usa y vence si pasa
// el tiempo sin actividad. Se ajusta con SESSION_IDLE_MINUTES (entre 5 y 1440).
const raw = Number(process.env.SESSION_IDLE_MINUTES ?? "30");
const minutes = Number.isFinite(raw) && raw >= 5 && raw <= 1440 ? raw : 30;

export const sessionConfig = {
  expiresIn: minutes * 60,
  updateAge: Math.min(300, minutes * 20),
};
