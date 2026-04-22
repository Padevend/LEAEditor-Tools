import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        tn: {
          bg: '#1a1b26',
          fg: '#c0caf5',
          accent: '#7aa2f7',
          accent2: '#bb9af7',
          panel: '#1f2335',
          panel2: '#24283b',
          border: '#2f354f',
          muted: '#565f89',
          success: '#9ece6a',
          warn: '#e0af68',
          danger: '#f7768e',
        },
      },
      boxShadow: {
        soft: '0 8px 24px rgba(0,0,0,0.25)',
      },
    },
  },
  plugins: [],
} satisfies Config
