import type { Config } from 'tailwindcss';

/**
 * HMR Pharmacies design tokens.
 * Every palette value is driven by CSS custom properties declared in
 * `src/app/globals.css` (`:root` = dark emerald identity, `.theme-light` = white
 * dashboard/kiosk surfaces). Colours are stored as RGB channels so Tailwind
 * opacity modifiers such as `bg-surface/80` keep working.
 */
const rgb = (name: string) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: rgb('brand-50'),
          100: rgb('brand-100'),
          200: rgb('brand-200'),
          300: rgb('brand-300'),
          400: rgb('brand-400'),
          500: rgb('brand-500'),
          600: rgb('brand-600'),
          700: rgb('brand-700'),
          800: rgb('brand-800'),
          900: rgb('brand-900'),
          950: rgb('brand-950'),
        },
        gold: {
          50: rgb('gold-50'),
          100: rgb('gold-100'),
          200: rgb('gold-200'),
          300: rgb('gold-300'),
          400: rgb('gold-400'),
          500: rgb('gold-500'),
          600: rgb('gold-600'),
          700: rgb('gold-700'),
          800: rgb('gold-800'),
          900: rgb('gold-900'),
        },
        ink: {
          DEFAULT: rgb('ink'),
          soft: rgb('ink-soft'),
          muted: rgb('ink-muted'),
          faint: rgb('ink-faint'),
        },
        canvas: rgb('bg'),
        bg2: rgb('bg-2'),
        surface: {
          DEFAULT: rgb('surface'),
          2: rgb('surface-2'),
        },
        line: 'rgb(var(--line-rgb) / calc(var(--line-alpha) * <alpha-value>))',
        'line-2': 'rgb(var(--line-2-rgb) / calc(var(--line-2-alpha) * <alpha-value>))',
        danger: {
          50: rgb('danger-50'),
          100: rgb('danger-100'),
          200: rgb('danger-200'),
          500: rgb('danger-500'),
          600: rgb('danger-600'),
          700: rgb('danger-700'),
        },
        warn: {
          50: rgb('warn-50'),
          100: rgb('warn-100'),
          500: rgb('warn-500'),
          600: rgb('warn-600'),
        },
        info: {
          50: rgb('info-50'),
          100: rgb('info-100'),
          500: rgb('info-500'),
          600: rgb('info-600'),
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Cairo Variable', 'Inter Variable', 'system-ui', 'sans-serif'],
        arabic: ['"Cairo Variable"', 'Cairo', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Cairo Variable', 'Inter Variable', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        cardHover: 'var(--shadow-card-hover)',
        float: 'var(--shadow-float)',
        glow: 'var(--shadow-glow)',
        innerLight: 'var(--shadow-inner-light)',
        soft: 'var(--shadow-soft)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #1fbf75 0%, #0f8a4f 55%, #0b6a3d 100%)',
        'deep-gradient': 'linear-gradient(150deg, #0a2216 0%, #06180f 50%, #04120b 100%)',
        'gold-gradient': 'linear-gradient(135deg, #f6dd98 0%, #d9b45a 55%, #a9822b 100%)',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'shimmer-rtl': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        'gradient-pan': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.8s infinite ease-in-out',
        float: 'float 6s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 2.2s cubic-bezier(0.2, 0.6, 0.3, 1) infinite',
        'gradient-pan': 'gradient-pan 8s ease infinite',
      },
    },
  },
  plugins: [],
};

export default config;
