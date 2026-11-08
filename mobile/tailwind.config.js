/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Brand: deep Algerian green + warm sand neutrals
        brand: { 50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857', 800: '#065F46', 900: '#064E3B', 950: '#022C22' },
        sand: { 50: '#FAFAF7', 100: '#F5F5F0', 200: '#E9E7DF', 300: '#D6D3C8', 400: '#A8A397', 500: '#78746A', 600: '#57534A', 700: '#3F3C35', 800: '#29271F', 900: '#1A1914' },
      },
    },
  },
  plugins: [],
};
