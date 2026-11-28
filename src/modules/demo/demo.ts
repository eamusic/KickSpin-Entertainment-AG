// Modo demo: permite, también en producción, el dinero ficticio y el casino simulado.
// Solo para mostrar el producto. Nunca debe estar activo con pagos reales.
export function isDemo() {
  return process.env.DEMO_MODE === "true";
}
