import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "#07070b",
        obsidian: "#0d0d16",
        surface: "#131322",
        "surface-light": "#1b1b2f",
        neon: {
          purple: "#9333ea",
          violet: "#a855f7",
          blue: "#3b82f6",
          cyan: "#06b6d4",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-orbitron)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "neon-purple": "0 0 25px rgba(147, 51, 234, 0.35)",
        "neon-blue": "0 0 25px rgba(59, 130, 246, 0.35)",
        "neon-combo": "0 0 35px rgba(147, 51, 234, 0.25), 0 0 15px rgba(59, 130, 246, 0.2)",
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
