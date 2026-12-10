/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#b9d0ff',
          300: '#8fb2ff',
          400: '#5f8dff',
          500: '#3a68f5',
          600: '#2a4fd6',
          700: '#233fac',
          800: '#213788',
          900: '#1f316c',
        },
      },
    },
  },
  plugins: [],
};
