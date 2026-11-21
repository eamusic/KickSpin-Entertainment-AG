// crypto.randomUUID solo existe en HTTPS o localhost.
// getRandomValues funciona también en http://192.168.x.x durante el desarrollo.
export function newRequestId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
