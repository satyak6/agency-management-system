/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],

  theme: {
    extend: {
      colors: {
        burgundy: {
          700: "#70012B",
          800: "#5D0124",
          900: "#4B011D",
          950: "#380116",
          deep: "#25000E",
          black: "#130007",
        },

        ivory: {
          DEFAULT: "#F8F3E7",
          soft: "#FCFAF5",
          muted: "#D9BFC3",
        },
      },
    },
  },

  plugins: [],
};