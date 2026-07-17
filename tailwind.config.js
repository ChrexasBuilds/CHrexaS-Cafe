/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#C0392B', // Deep red
          dark: '#962D22',
          light: '#E74C3C',
        },
        secondary: {
          DEFAULT: '#F39C12', // Warm yellow
          dark: '#D68910',
          light: '#F5B041',
        },
        charcoal: {
          DEFAULT: '#2C3E50',
          dark: '#1A252F',
          light: '#34495E',
        }
      },
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
