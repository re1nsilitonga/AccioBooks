/** @type {import('tailwindcss').Config} */
export default {
  // TAMBAHKAN BARIS INI (PENTING!)
  darkMode: "class",

  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          red: "#8B0000",
          gold: "#D4AF37",
          cream: "#FDFbf7",
          dark: "#1a1a1a",
          surface: "#ffffff",
        },
      },
      fontFamily: {
        serif: ["Merriweather", "serif"],
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
