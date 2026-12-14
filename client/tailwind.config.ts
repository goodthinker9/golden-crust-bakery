import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // ── Colour tokens ─────────────────────────────────────
      colors: {
        // Brand
        cream: {
          50:  'var(--color-cream-50)',
          100: 'var(--color-cream-100)',
          200: 'var(--color-cream-200)',
        },
        brown: {
          900: 'var(--color-brown-900)',
          800: 'var(--color-brown-800)',
          700: 'var(--color-brown-700)',
          600: 'var(--color-brown-600)',
          400: 'var(--color-brown-400)',
        },
        gold: {
          500: 'var(--color-gold-500)',
          400: 'var(--color-gold-400)',
          300: 'var(--color-gold-300)',
        },
        // Semantic aliases
        background: 'var(--color-background)',
        surface:    'var(--color-surface)',
        border:     'var(--color-border)',
        text: {
          primary:   'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted:     'var(--color-text-muted)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover:   'var(--color-accent-hover)',
          // Darker gold for text on cream: the bright gold fails 4.5:1.
          ink:     'var(--color-accent-ink)',
        },
      },

      // ── Typography ────────────────────────────────────────
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans:    ['DM Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
        '7xl': ['4.5rem', { lineHeight: '1.05' }],
        '8xl': ['6rem',   { lineHeight: '1' }],
      },
      letterSpacing: {
        tighter: '-0.04em',
        display: '-0.02em',
        wide:    '0.08em',
        widest:  '0.2em',
      },

      // ── Spacing ───────────────────────────────────────────
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        30: '7.5rem',
        section: '6rem',
      },

      // ── Border radius ─────────────────────────────────────
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
        pill: '9999px',
      },

      // ── Shadows ───────────────────────────────────────────
      boxShadow: {
        card:   '0 2px 24px 0 rgb(0 0 0 / 0.06)',
        'card-hover': '0 8px 40px 0 rgb(0 0 0 / 0.12)',
        glow:   '0 0 24px 0 var(--color-gold-500)',
      },

      // ── Transitions ───────────────────────────────────────
      transitionTimingFunction: {
        'in-expo':  'cubic-bezier(0.95, 0.05, 0.795, 0.035)',
        'out-expo': 'cubic-bezier(0.19, 1, 0.22, 1)',
        spring:     'cubic-bezier(0.37, 0, 0.63, 1)',
      },
      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
        '800': '800ms',
      },

      // ── Animation ─────────────────────────────────────────
      keyframes: {
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        marquee: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'pulse-gold': {
          '0%, 100%': { boxShadow: '0 0 0 0 var(--color-gold-500)' },
          '50%':      { boxShadow: '0 0 0 8px transparent' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s var(--ease-out-expo) forwards',
        'marquee': 'marquee 24s linear infinite',
        'pulse-gold': 'pulse-gold 2s ease infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
