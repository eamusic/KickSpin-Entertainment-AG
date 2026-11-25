// Fecha y hora en horario de Madrid, igual para el servidor y para el navegador
export function fmtDate(d: Date | null | undefined) {
  if (!d) return "—";
  return d.toLocaleString("es-ES", {
    timeZone: "Europe/Madrid",
    dateStyle: "short",
    timeStyle: "short",
  });
}
