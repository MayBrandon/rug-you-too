import type { Config } from "tailwindcss";

// Palette et typos issues de la maquette validée (canvas "Rug You Too — Maquette").
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: {
          950: "rgb(var(--base-950) / <alpha-value>)",
          900: "rgb(var(--base-900) / <alpha-value>)",
          800: "rgb(var(--base-800) / <alpha-value>)",
          700: "rgb(var(--base-700) / <alpha-value>)",
          600: "rgb(var(--base-600) / <alpha-value>)",
        },
        accent: {
          pink: "rgb(var(--accent-pink) / <alpha-value>)",
          gold: "rgb(var(--accent-gold) / <alpha-value>)",
          teal: "rgb(var(--accent-teal) / <alpha-value>)",
          violet: "rgb(var(--accent-violet) / <alpha-value>)",
        },
        ink: {
          light: "rgb(var(--ink-light) / <alpha-value>)",
          muted: "rgb(var(--ink-muted) / <alpha-value>)",
          faint: "rgb(var(--ink-faint) / <alpha-value>)",
        },
        hero: {
          via: "rgb(var(--hero-via) / <alpha-value>)",
          to: "rgb(var(--hero-to) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"], // Anton
        body: ["var(--font-body)", "sans-serif"], // Barlow Condensed
      },
    },
  },
  plugins: [],
};

export default config;
