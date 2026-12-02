/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Koyu zemin tonları
        ink: {
          DEFAULT: "#000000",
          900: "#0A0A0B",
          800: "#121214",
          700: "#1A1A1D",
          600: "#26262B",
        },
        // WC26 canlı palet (tur renkleri ile eşleşir)
        wc: {
          cyan: "#22D3EE",
          lime: "#A3E635",
          amber: "#FACC15",
          orange: "#FB923C",
          pink: "#F472B6",
          violet: "#C084FC",
          red: "#FB7185",
          blue: "#60A5FA",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-glow": {
          "0%,100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-up": "fade-up .35s ease-out both",
        "pulse-glow": "pulse-glow 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
