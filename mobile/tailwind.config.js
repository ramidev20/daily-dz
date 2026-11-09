const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // 'class' (not the default 'media'): NativeWind's web runtime throws
  // "Cannot manually set color scheme, as dark mode is type 'media'" otherwise.
  // The app is light-only, so this changes nothing visually.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand colour comes from CSS variables set by <ThemeRoot> (src/theme), so it can change at runtime.
        brand: Object.fromEntries(shades.map((s) => [s, `rgb(var(--brand-${s}) / <alpha-value>)`])),
        sand: { 50: '#FAFAF7', 100: '#F5F5F0', 200: '#E9E7DF', 300: '#D6D3C8', 400: '#A8A397', 500: '#78746A', 600: '#57534A', 700: '#3F3C35', 800: '#29271F', 900: '#1A1914' },
      },
    },
  },
  plugins: [],
};
