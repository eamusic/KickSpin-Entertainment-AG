import type { NextConfig } from "next";

// Tu portátil antiguo necesita el binario WASM. En producción (Railway) se define
// NEXT_NATIVE_SWC=true y se usa el compilador nativo, que es más rápido.
const useNative = process.env.NEXT_NATIVE_SWC === "true";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.6", "10.93.162.118"],
  ...(useNative ? {} : { experimental: { useWasmBinary: true } }),
};

export default nextConfig;
