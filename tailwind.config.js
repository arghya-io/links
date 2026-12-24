/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', "Syne", "sans-serif"],
        mono: ['"Space Mono"', "monospace"],
      },
      colors: {
        ink: "#0E0E0E",
        paper: "#FFF6E5",
        acid: "#D4FF00",
        cobalt: "#1D3BFF",
        hot: "#FF2A85",
        tangerine: "#FF6B00",
        mint: "#00E5A3",
      },
      boxShadow: {
        brutal: "6px 6px 0px #0E0E0E",
        "brutal-lg": "10px 10px 0px #0E0E0E",
        "brutal-sm": "4px 4px 0px #0E0E0E",
      },
    },
  },
  plugins: [],
};
