import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.6", "10.93.162.118"],
  experimental: {
    useWasmBinary: true,
  },
};

export default nextConfig;
