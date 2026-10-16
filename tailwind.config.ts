import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: "#F7F6F2",
          dark: "#111110",
        },
        charcoal: {
          50: "#2C2C28",
          100: "#252522",
          200: "#1E1E1C",
          300: "#1B1B19",
          400: "#161614",
          500: "#111110",
          DEFAULT: "#111110",
        },
        cobalt: {
          DEFAULT: "#2146E8",
          struct: "#1F3FD8",
          cta: "#2146E8",
          dim: "#1A2E8C",
          deep: "#1238F5",
          light: "#EEF2FF",
          50: "#F0F4FF",
          100: "#E0EAFF",
          500: "#2146E8",
          600: "#1238F5",
          700: "#0D2BD4",
        },
        ivory: {
          DEFAULT: "#F7F6F2",
          dark: "#EFECE6",
          50: "#FCFCFA",
          100: "#F7F6F2",
          200: "#EAE7DF",
        },
        navy: {
          DEFAULT: "#101C3B",
          dark: "#0B132B",
          light: "#1C2E5E",
          muted: "#3E4C75",
          800: "#15244C",
          900: "#101C3B",
          950: "#080E20",
        },
        lavender: {
          DEFAULT: "#EAE6FF",
          light: "#F5F3FF",
          dark: "#D0C9FF",
        },
        lime: {
          DEFAULT: "#C8F44D",
          light: "#E1FB88",
          dark: "#A3DB1F",
          hover: "#A8D438",
        },
        sky: {
          DEFAULT: "#DDEEFF",
          light: "#F0F7FF",
        },
        violet: {
          DEFAULT: "#8A55F7",
        },
        pink: {
          DEFAULT: "#F7DFF3",
        },
        amber: {
          DEFAULT: "#F59E0B",
          bg: "#FEF3C7",
          500: "#F59E0B",
        },
        "green-brand": {
          DEFAULT: "#10B981",
          bg: "#D1FAE5",
          500: "#10B981",
        },
        confirmed: {
          DEFAULT: "#10B981",
          light: "#D1FAE5",
        },
        decision: {
          DEFAULT: "#F59E0B",
          light: "#FEF3C7",
        },
        danger: {
          DEFAULT: "#EF4444",
          light: "#FEE2E2",
        },
        border: {
          DEFAULT: "#E5E3DC",
          subtle: "#E5E3DC",
          mid: "#D4D1C8",
        },
        code: {
          DEFAULT: "#1E293B",
          text: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-space-grotesk)",
          '"Space Grotesk"',
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        display: [
          "var(--font-bricolage)",
          '"Bricolage Grotesque"',
          "var(--font-space-grotesk)",
          "sans-serif",
        ],
        mono: [
          "var(--font-geist-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "monospace",
        ],
        serif: [
          "var(--font-instrument-serif)",
          "Georgia",
          "serif",
        ],
        editorial: [
          "var(--font-instrument-serif)",
          "Georgia",
          "serif",
        ],
        human: [
          "var(--font-bricolage)",
          '"Bricolage Grotesque"',
          "sans-serif",
        ],
        bricolage: [
          "var(--font-bricolage)",
          '"Bricolage Grotesque"',
          "sans-serif",
        ],
        syne: [
          "var(--font-syne)",
          '"Syne"',
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
