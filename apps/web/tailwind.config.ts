import type { Config } from "tailwindcss";

// Colours and type follow the supplied design guide: blue primary, navy secondary,
// teal and cool neutral accents, white surfaces, Inter throughout.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0065bd", dark: "#00539c", light: "#e8f1fa" },
        navy: { DEFAULT: "#193d68", light: "#24507f" },
        teal: "#78a2a7",
        neutral: "#bfced6",
        mist: "#f3f6f8",
        ink: "#1f1f1f",
        line: "#d7dde3",
        error: "#d92d20",
      },
      fontFamily: { sans: ["Inter", "system-ui", "Segoe UI", "Arial", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
