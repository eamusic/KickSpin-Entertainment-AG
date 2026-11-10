/** @type {import('next').NextConfig} */
const nextConfig: import('next').NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Definir explícitamente la raíz para evitar la advertencia de múltiples lockfiles
    root: 'C:\\Users\\EA Developer\\Documents\\proyecto-iGaming\\frontend', 
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;