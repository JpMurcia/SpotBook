/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#22c55e',
          dark: '#16a34a',
          darker: '#052e16',
        },
        surface: {
          dark: '#0f172a',
          darkest: '#0b1220',
          light: '#eef1f0',
          lighter: '#f1f5f4',
          lightest: '#e8efe9',
        },
        ink: {
          light: '#e2e8f0',
          muted: '#64748b',
          subtle: '#94a3b8',
        },
      },
    },
  },
  plugins: [],
};
