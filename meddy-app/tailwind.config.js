/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // ثوابت العلامة (ثابتة في الوضعين)
        brand: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          light: '#EAF3FF',
          dark: '#0F1F3D',
          '2': '#5BA4FF',
          sky: '#5BA4FF',
          pink: '#FFC0D6',
          ink: 'var(--brand-ink)',
        },
        primary: 'rgb(var(--brand-rgb) / <alpha-value>)',
        accent: {
          DEFAULT: '#0F766E',
          hover: '#115E59',
          light: '#CCFBF1',
          ink: 'var(--accent-ink)',
        },
        success: {
          DEFAULT: '#0F766E',
          hover: '#115E59',
          light: '#CCFBF1',
          ink: 'var(--accent-ink)',
        },
        gold: {
          DEFAULT: '#F5B301',
          hover: '#D99A00',
          light: '#FEF3C7',
          ink: 'var(--gold-ink)',
        },
        warn: {
          DEFAULT: '#B45309',
          hover: '#92400E',
          light: '#FEF3C7',
          ink: 'var(--warn-ink)',
        },
        danger: {
          DEFAULT: '#DC2626',
          hover: '#B91C1C',
          light: '#FEE2E2',
          ink: 'var(--danger-ink)',
        },
        info: {
          DEFAULT: '#3B82F6',
          hover: '#2563EB',
          light: '#EFF6FF',
        },
        // ألوان السطح والنصوص تتبع الوضع (فاتح/ليلي) تلقائياً
        border: 'rgb(var(--border-rgb) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--surface-default-rgb) / <alpha-value>)',
          card: 'rgb(var(--surface-card-rgb) / <alpha-value>)',
          soft: 'rgb(var(--surface-soft-rgb) / <alpha-value>)',
          border: 'rgb(var(--border-rgb) / <alpha-value>)',
        },
        content: {
          DEFAULT: 'rgb(var(--content-default-rgb) / <alpha-value>)',
          muted: 'rgb(var(--content-muted-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--content-subtle-rgb) / <alpha-value>)',
          inverse: 'rgb(var(--content-inverse-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Tajawal', 'Inter', 'system-ui', 'sans-serif'],
        arabic: ['Tajawal', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'sm': '6px',
        'md': '10px',
        'lg': '14px',
        'xl': '20px',
        '2xl': '24px',
        'full': '9999px',
      },
      boxShadow: {
        'sm': '0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08)',
        'md': '0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.08)',
        'lg': '0 10px 15px -3px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.08)',
        'xl': '0 20px 25px -5px rgb(0 0 0 / 0.12), 0 8px 10px -6px rgb(0 0 0 / 0.08)',
        'brand': '0 8px 24px -4px rgba(37, 99, 235, 0.28)',
        'elevated': '0 12px 28px -10px rgb(0 0 0 / 0.18), 0 4px 10px -6px rgb(0 0 0 / 0.10)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #5BA4FF 0%, #2563EB 100%)',
        'brand-gradient-soft': 'linear-gradient(135deg, rgba(91,164,255,0.14) 0%, rgba(37,99,235,0.12) 100%)',
        'brand-gradient-deep': 'linear-gradient(135deg, #2563EB 0%, #0F1F3D 100%)',
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        '2xl': '48px',
      },
      animation: {
        'float': 'float 4s ease-in-out infinite',
        'pulse-slow': 'pulse-slow 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-up': 'slideUp 0.3s ease-out forwards',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'node-ring': 'nodeRing 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shake': 'shake 0.4s ease-in-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'pulse-slow': {
          '0%, 100%': { opacity: 0.6 },
          '50%': { opacity: 1 },
        },
        'slideUp': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fadeIn': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        // حلقة نابضة للعقدة الحالية
        nodeRing: {
          '0%': { transform: 'scale(1)', opacity: 0.55 },
          '70%': { transform: 'scale(1.5)', opacity: 0 },
          '100%': { transform: 'scale(1.5)', opacity: 0 },
        },
        // اهتزاز خفيف للعقدة المقفلة عند الضغط
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-3px)' },
          '40%': { transform: 'translateX(3px)' },
          '60%': { transform: 'translateX(-2px)' },
          '80%': { transform: 'translateX(2px)' },
        },
      },
    },
  },
  plugins: [],
}
