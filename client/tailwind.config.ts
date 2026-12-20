import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#070A14',
        night: '#120B2B',
        panel: { top: '#2B1766', bottom: '#170C3A' },
        violet: { 300: '#C4B5FD', 400: '#A78BFA', 500: '#7C3AED' },
        silver: { 100: '#E9E6F5', 400: '#A9A5C2' },
        gold: { 400: '#E8B84A', 900: '#1A0F06' },
        success: '#3DDC97',
        blood: '#B3122E',
        danger: '#FF5C7A',
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        body: ['Barlow', 'sans-serif'],
      },
      borderRadius: { hero: '28px', card: '20px' },
      boxShadow: {
        panel: '0 18px 40px -12px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.08)',
        glow: '0 0 24px -2px rgba(167,139,250,.55)',
        gold: '0 0 28px -4px rgba(232,184,74,.45)',
      },
      keyframes: {
        drift: {
          '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(3%,-4%,0) scale(1.08)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%) skewX(-18deg)' },
          '100%': { transform: 'translateX(220%) skewX(-18deg)' },
        },
        pulseGlow: { '0%,100%': { boxShadow: '0 8px 24px -6px rgba(124,58,237,.7)' }, '50%': { boxShadow: '0 0 34px 2px rgba(167,139,250,.85)' } },
        flashUp: { '0%': { color: '#3DDC97', textShadow: '0 0 12px #3DDC97' }, '100%': {} },
        flashDown: { '0%': { color: '#FF5C7A', textShadow: '0 0 12px #FF5C7A' }, '100%': {} },
      },
      animation: {
        drift: 'drift 18s ease-in-out infinite',
        sheen: 'sheen 1.1s ease-out 1',
        pulseGlow: 'pulseGlow 1.8s ease-in-out infinite',
        flashUp: 'flashUp .9s ease-out 1',
        flashDown: 'flashDown .9s ease-out 1',
      },
    },
  },
  plugins: [],
} satisfies Config
