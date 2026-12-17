"use client"

import { MoonStar, SunMedium } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

function ThemeToggleButton({ className = '', compact = false }) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-white active:scale-95',
        'dark:border-slate-700/80 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:border-slate-600',
        compact ? 'h-10 w-10' : 'h-10 px-3 text-sm font-semibold',
        'theme-toggle-btn',
        className,
      ].join(' ')}
    >
      {isDark ? <SunMedium className="h-4 w-4 text-amber-400" /> : <MoonStar className="h-4 w-4 text-indigo-600" />}
      {!compact && <span>{isDark ? 'Light' : 'Dark'} mode</span>}
    </button>
  )
}

export default ThemeToggleButton
