// Design tokens come from DESIGN.md. Do not hardcode hex values in components.
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        surface: {
          DEFAULT: "#FFFFFF",
          dim: "#F5F7F6",
          bright: "#FFFFFF",
        },
        "surface-container": {
          lowest: "#FFFFFF",
          low: "#F8F9F9",
          DEFAULT: "#F2F4F3",
          high: "#ECEEED",
          highest: "#E6E8E7",
        },
        "on-surface": {
          DEFAULT: "#101413",
          variant: "#5B6660",
        },
        "inverse-surface": "#2E3131",
        "inverse-on-surface": "#F5F7F6",
        outline: {
          DEFAULT: "#79857F",
          variant: "#D1D9D5",
        },
        primary: {
          DEFAULT: "#2ED9A3",
          container: "#B8F5DE",
        },
        "on-primary": {
          DEFAULT: "#003827",
          container: "#00432F",
        },
        secondary: {
          DEFAULT: "#5B6660",
          container: "#E6E8E7",
        },
        "on-secondary": {
          DEFAULT: "#FFFFFF",
          container: "#3A413D",
        },
        tertiary: {
          DEFAULT: "#F5A623",
          container: "#FFDFA8",
        },
        "on-tertiary": {
          DEFAULT: "#402D00",
          container: "#523F00",
        },
        error: {
          DEFAULT: "#BA1A1A",
          container: "#FFDAD6",
        },
        "on-error": {
          DEFAULT: "#FFFFFF",
          container: "#410002",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      fontSize: {
        // display-lg drops to 32px on mobile. Apply via md: variant.
        "display-lg": ["48px", { lineHeight: "56px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "display-lg-mobile": ["32px", { lineHeight: "40px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "headline-md": ["24px", { lineHeight: "32px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "24px", fontWeight: "400" }],
        "data-lg": ["32px", { lineHeight: "40px", letterSpacing: "-0.04em", fontWeight: "600" }],
        "data-md": ["18px", { lineHeight: "24px", fontWeight: "500" }],
        "label-caps": ["12px", { lineHeight: "16px", letterSpacing: "0.05em", fontWeight: "700" }],
      },
      borderRadius: {
        sm: "0.25rem",
        DEFAULT: "0.5rem",
        md: "0.75rem",
        lg: "1rem",
        xl: "1.5rem",
      },
      boxShadow: {
        // Level 1 card lift per DESIGN.md.
        card: "0 4px 15px rgba(0, 0, 0, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
