/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        np: {
          bg: {
            primary: "#050a0f",
            secondary: "#0a1220",
            tertiary: "#0f1a2e",
            surface: "#111d30",
            elevated: "#162340",
          },
          border: {
            DEFAULT: "#1e3a5f",
            subtle: "#162340",
            active: "#2563eb",
            glow: "#3b82f6",
          },
          text: {
            primary: "#e2e8f0",
            secondary: "#94a3b8",
            muted: "#475569",
            accent: "#60a5fa",
          },
          accent: {
            blue: "#3b82f6",
            cyan: "#06b6d4",
            green: "#10b981",
            amber: "#f59e0b",
            red: "#ef4444",
            purple: "#8b5cf6",
          },
          status: {
            online: "#10b981",
            warning: "#f59e0b",
            error: "#ef4444",
            idle: "#6b7280",
            inference: "#8b5cf6",
          },
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Orbitron", "Inter", "sans-serif"],
      },
      animation: {
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "scan-line": "scan-line 3s linear infinite",
        "data-flow": "data-flow 1s linear infinite",
        "fade-in": "fade-in 0.2s ease-out",
        "slide-up": "slide-up 0.3s ease-out",
        radar: "radar 3s linear infinite",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 5px currentColor" },
          "50%": { opacity: "0.6", boxShadow: "0 0 20px currentColor, 0 0 40px currentColor" },
        },
        "scan-line": {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
        "data-flow": {
          "0%": { strokeDashoffset: "100" },
          "100%": { strokeDashoffset: "0" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        radar: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      backgroundImage: {
        "grid-pattern": `linear-gradient(rgba(59,130,246,0.05) 1px, transparent 1px),
                         linear-gradient(90deg, rgba(59,130,246,0.05) 1px, transparent 1px)`,
        "radial-glow": "radial-gradient(ellipse at center, rgba(59,130,246,0.1) 0%, transparent 70%)",
        "scan-gradient": "linear-gradient(180deg, transparent 0%, rgba(6,182,212,0.05) 50%, transparent 100%)",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
