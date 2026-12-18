import type { Config } from "tailwindcss";

// Only the colours from the supplied palette are used. Lighter shades are the same
// colours at lower strength (for example bg-brand/10), never new colours.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    // Square corners everywhere
    borderRadius: { none: "0", sm: "0", DEFAULT: "0", md: "0", lg: "0", xl: "0", "2xl": "0", "3xl": "0", full: "0" },
    extend: {
      colors: {
        brand: "#0065bd",
        navy: "#193d68",
        teal: "#78a2a7",
        neutral: "#bfced6",
        ink: "#1f1f1f",
        line: "#d7dde3",
        error: "#d92d20",
      },
      backgroundImage: {
        // Soft, light gradients built from the palette
        hero: "linear-gradient(120deg, #ffffff 0%, #bfced6 100%)",
        soft: "linear-gradient(180deg, #ffffff 0%, rgba(191,206,214,0.6) 100%)",
        bar: "linear-gradient(90deg, #193d68 0%, #0065bd 100%)",
        // Buttons: the primary blue with a lighter end, white text stays readable
        action: "linear-gradient(90deg, #0065bd 0%, #1f78c6 100%)",
        "action-hover": "linear-gradient(90deg, #00579f 0%, #0065bd 100%)",
      },
      fontFamily: { sans: ["Inter", "system-ui", "Segoe UI", "Arial", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
