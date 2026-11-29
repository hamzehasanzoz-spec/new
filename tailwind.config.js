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
        // الألوان الأساسية لـ MEDDY BUDDY
        brand: {
          DEFAULT: '#8B5CF6',      // بنفسجي أساسي
          hover: '#7C3AED',        // بنفسجي داكن عند التمرير
          light: '#EDE9FE',        // بنفسجي فاتح للخلفيات
          dark: '#6D28D9',         // بنفسجي very dark
        },
        // الألوان الثانوية
        accent: {
          DEFAULT: '#10B981',      // أخضر للنجاح والإيجابية
          hover: '#059669',
          light: '#D1FAE5',
        },
        warn: {
          DEFAULT: '#F59E0B',      // برتقالي للتحذير
          hover: '#D97706',
          light: '#FEF3C7',
        },
        danger: {
          DEFAULT: '#EF4444',      // أحمر للأخطاء
          hover: '#DC2626',
          light: '#FEE2E2',
        },
        info: {
          DEFAULT: '#3B82F6',      // أزرق للمعلومات
          hover: '#2563EB',
          light: '#EFF6FF',
        },
        // ألوان السطح والخلفيات
        surface: {
          DEFAULT: '#08090D',      // خلفية رئيسية داكنة
          card: '#101219',         // خلفية البطاقات
          soft: '#161925',         // خلفية ناعمة للعناصر الفرعية
          border: '#242838',       // حدود العناصر
        },
        // ألوان النصوص
        content: {
          DEFAULT: '#EEF0F6',      // نص أساسي أبيض خفيف
          muted: '#9AA0B5',        // نص ثانوي رمادي
          subtle: '#666D84',       // نص خفيف جداً
          inverse: '#08090D',      // نص على خلفيات ملونة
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
        'sm': '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        'lg': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        'xl': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
        'brand': '0 8px 24px -4px rgba(139, 92, 246, 0.35)',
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
      },
    },
  },
  plugins: [],
}