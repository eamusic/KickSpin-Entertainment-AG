export function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function toMilli(decimalOdds: number): number {
  return Math.round(decimalOdds * 1000);
}

// Quita el margen del proveedor (normaliza las probabilidades) y aplica el margen propio.
export function applyMargin(decimalOdds: number[], marginPercent: number): number[] {
  const probs = decimalOdds.map((o) => 1 / o);
  const total = probs.reduce((a, b) => a + b, 0);
  return probs.map((p) => 1 / ((p / total) * (1 + marginPercent / 100)));
}
