/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./lib/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#00FF87",
        "primary-dim": "#00CC6A",
        secondary: "#FFB800",
        danger: "#FF4444",
        dark: {
          900: "#0A0E1A",
          800: "#111827",
          700: "#1A2332",
          600: "#243044",
          500: "#2E3D56",
        },
        glass: {
          light: "rgba(255,255,255,0.08)",
          medium: "rgba(255,255,255,0.12)",
          heavy: "rgba(255,255,255,0.18)",
        },
      },
      fontFamily: {
        sans: ["System"],
      },
    },
  },
  plugins: [],
};
