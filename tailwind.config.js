/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#E6F3EF',
          100: '#B3DCD0',
          200: '#80C5B0',
          300: '#4DAE90',
          400: '#269A78',
          500: '#008060',
          600: '#006B50',
          700: '#004C3F',
          800: '#003D32',
          900: '#002E26',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
