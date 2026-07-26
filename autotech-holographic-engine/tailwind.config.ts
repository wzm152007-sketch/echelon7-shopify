import type { Config } from 'tailwindcss';

/**
 * Tailwind design tokens for the "Liquid Glass" design system.
 *
 * The palette, blur scale, radii and easings mirror the constants exported from
 * `src/lib/constants.ts` so that CSS utilities and the WebGL/JS layer stay in
 * sync. Anything consumed by both worlds lives here and there.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        glass: {
          base: 'rgba(255,255,255,0.08)',
          strong: 'rgba(255,255,255,0.16)',
          border: 'rgba(255,255,255,0.24)',
          shadow: 'rgba(8,10,20,0.55)',
        },
        holo: {
          cyan: '#38e8ff',
          blue: '#2b7bff',
          violet: '#7a5cff',
          magenta: '#ff3ea5',
          void: '#05060c',
          panel: '#0b0e18',
        },
        siv: {
          plate: '#f4f6fb',
          band: '#0033a0',
          text: '#101318',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'SF Pro Display', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'SF Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        chassis: '48px',
        island: '28px',
        card: '22px',
      },
      backdropBlur: {
        glass: '28px',
        island: '18px',
      },
      boxShadow: {
        chassis: '0 40px 120px -30px rgba(8,10,20,0.75), inset 0 1px 0 rgba(255,255,255,0.18)',
        island: '0 12px 40px -8px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22)',
        card: '0 20px 60px -20px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.2)',
        specular: 'inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(255,255,255,0.06)',
      },
      transitionTimingFunction: {
        ios: 'cubic-bezier(0.32, 0.72, 0, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        'glass-float': {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(0,-14px,0) scale(1.03)' },
        },
        'sheen': {
          '0%': { transform: 'translateX(-120%) skewX(-18deg)' },
          '100%': { transform: 'translateX(220%) skewX(-18deg)' },
        },
        'scan': {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '0 -200px' },
        },
      },
      animation: {
        'glass-float': 'glass-float 9s ease-in-out infinite',
        sheen: 'sheen 3.4s ease-in-out infinite',
        scan: 'scan 6s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
