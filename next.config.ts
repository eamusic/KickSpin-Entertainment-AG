import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Tu portátil antiguo necesita el binario WASM. En producción (Railway) se define
// NEXT_NATIVE_SWC=true y se usa el compilador nativo, que es más rápido.
const useNative = process.env.NEXT_NATIVE_SWC === "true";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.6", "10.93.162.118"],
  ...(useNative ? {} : { experimental: { useWasmBinary: true } }),
};

// Sentry en la compilación: sube los source maps solo si existe SENTRY_AUTH_TOKEN
// (con SENTRY_ORG y SENTRY_PROJECT). Sin el token compila igual, sin subir nada.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  telemetry: false,
  widenClientFileUpload: true,
  sourcemaps: {
    // Los source maps del navegador se borran del build siempre, se hayan subido o no:
    // nunca se sirven al público
    delete: true,
  },
});
