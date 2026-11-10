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
        mist: '#38BDF8',
        steel: '#64748B',
        marine: '#4338CA',
        mint: '#10B981',
        ember: '#F43F5E',
        primary: '#4F46E5',
        bgColor: '#F8FAFC',
        accent: '#06B6D4',
        secondaryUi: '#6366F1',
        success: '#10B981',
        warning: '#F59E0B',
        error: '#F43F5E',
        primaryText: '#0F172A',
        secondaryText: '#475569',
      },
      boxShadow: {
        panel: '0 20px 40px -15px rgba(15, 23, 42, 0.08)',
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeUp: 'fadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
}
