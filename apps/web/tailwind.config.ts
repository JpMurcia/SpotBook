import type { Config } from 'tailwindcss';

// Paleta fijada en el Principio X de .specify/memory/constitution.md — no reinterpretar
// libremente, y mantener en sync con apps/mobile/tailwind.config.js.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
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

export default config;
