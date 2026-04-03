import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        panel: '0 24px 80px rgba(15, 23, 42, 0.14)',
        glow: '0 0 0 1px rgba(255, 255, 255, 0.3), 0 24px 65px rgba(10, 37, 64, 0.22)',
      },
      backgroundImage: {
        grid: 'linear-gradient(rgba(15,23,42,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.08) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
} satisfies Config;
