import { defineConfig } from 'tailwindcss';
import typography from '@tailwindcss/typography';

export default defineConfig({
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        midnight: {
          950: '#05080c',
          900: '#0c0f14',
          800: '#11161d',
          700: '#1a202c',
          600: '#242b3a',
        },
        clay: {
          400: '#ff9f43',
          500: '#e86c00',
          600: '#cc5700',
          700: '#a04500',
        },
        zinc: {
          800: '#27272a',
          700: '#3f3f46',
          600: '#52525b',
          400: '#a1a1aa',
          300: '#d4d4d8',
        },
      },
      fontFamily: {
        // Be Vietnam Pro has complete Vietnamese glyph coverage (ă â ê ô ơ ư đ + tone marks).
        display: ['"Be Vietnam Pro"', '"Inter"', 'system-ui', 'sans-serif'],
        body: ['"Be Vietnam Pro"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Be Vietnam Pro"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'shimmer': 'skeleton-shimmer 1.5s infinite',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'fade-in': 'fadeIn 0.4s ease-out forwards',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        skeleton-shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(232, 108, 0, 0.2)' },
          '50%': { boxShadow: '0 0 40px rgba(232, 108, 0, 0.4)' },
        },
      },
    },
  },
  plugins: [typography],
});