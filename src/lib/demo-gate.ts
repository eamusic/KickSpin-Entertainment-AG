// Clave de acceso al demo. Solo actúa si existe DEMO_ACCESS_CODE.
export const GATE_COOKIE = "demo_access";

export function gateEnabled() {
  return Boolean(process.env.DEMO_ACCESS_CODE);
}

async function hmacHex(key: string, msg: string) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Valor de la cookie: cambia si cambia la clave o BETTER_AUTH_SECRET
export async function gateToken() {
  const code = process.env.DEMO_ACCESS_CODE ?? "";
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  return hmacHex(`${secret}:${code}`, "kickspin-demo-access-v1");
}

export async function codeMatches(input: string) {
  const code = process.env.DEMO_ACCESS_CODE ?? "";
  if (!code || !input) return false;
  // Se comparan resúmenes de longitud fija, no el texto de la clave
  return (await hmacHex("cmp", input)) === (await hmacHex("cmp", code));
}
