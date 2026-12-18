import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#b8005c", dark: "#8f0047", light: "#fde7f1" },
        navy: { DEFAULT: "#101c2c", light: "#1b2b40" },
      },
      fontFamily: { sans: ["Poppins", "system-ui", "Segoe UI", "Arial", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
