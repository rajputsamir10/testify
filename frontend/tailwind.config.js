/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
        heading: ['Space Grotesk', 'sans-serif'],
      },
      colors: {
        ink: '#0F172A',
        mist: '#8ACBD0',
        steel: '#475569',
        marine: '#170C79',
        mint: '#22C55E',
        ember: '#EF4444',
        primary: '#170C79',
        bgColor: '#EFE3CA',
        accent: '#56B6C6',
        secondaryUi: '#8ACBD0',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
        primaryText: '#0F172A',
        secondaryText: '#475569',
      },
      boxShadow: {
        panel: '0 16px 35px -20px rgba(15, 23, 42, 0.45)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.45s ease-out both',
      },
    },
  },
  plugins: [],
}
