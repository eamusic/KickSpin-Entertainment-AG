import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        noche: "#020617",
        pizarra: "#0F172A",
        esmeralda: "#10B981",
        ambar: "#F59E0B",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Arial", "sans-serif"],
        display: ["var(--font-montserrat)", "Arial", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderColor: { DEFAULT: "#1e293b" },
    },
  },
  plugins: [],
};

export default config;
