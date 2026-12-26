/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ksb: {
          navy: 'rgb(var(--ksb-navy) / <alpha-value>)',
          navy2: 'rgb(var(--ksb-navy2) / <alpha-value>)',
          accent: 'rgb(var(--ksb-accent) / <alpha-value>)',
          accent2: 'rgb(var(--ksb-accent2) / <alpha-value>)',
          gold: 'rgb(var(--ksb-gold) / <alpha-value>)',
          ink: 'rgb(var(--ksb-ink) / <alpha-value>)',
          muted: 'rgb(var(--ksb-muted) / <alpha-value>)',
          line: 'rgb(var(--ksb-line) / <alpha-value>)',
          surface: 'rgb(var(--ksb-surface) / <alpha-value>)',
          card: 'rgb(var(--ksb-card) / <alpha-value>)',
          input: 'rgb(var(--ksb-input) / <alpha-value>)',
          soft: 'rgb(var(--ksb-soft) / <alpha-value>)',
          faint: 'rgb(var(--ksb-faint) / <alpha-value>)',
          subtle: 'rgb(var(--ksb-subtle) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(43, 26, 18, 0.05), 0 8px 24px rgba(43, 26, 18, 0.06)',
        lift: '0 12px 32px rgba(43, 26, 18, 0.14)',
        focus: '0 0 0 4px rgba(139, 90, 43, 0.16)',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'slide-in': 'slide-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
