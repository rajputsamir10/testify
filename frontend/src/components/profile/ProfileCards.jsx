"use client"

import { Lock, Palette, ShieldCheck, UserRoundCog } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'

const joinClasses = (...classes) => classes.filter(Boolean).join(' ')

export function ProfilePageHeader({ description, rightAction = null }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Profile</h1>
        <p className="mt-1.5 text-base font-medium text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {rightAction}
    </div>
  )
}

export function ProfileTwoColumnLayout({ children }) {
  return <div className="grid gap-5 xl:grid-cols-12">{children}</div>
}

export function AccountDetailsCard({
  children,
  headerAction,
  footer = null,
  className = 'xl:col-span-8',
}) {
  const resolvedHeaderAction =
    headerAction !== undefined ? (
      headerAction
    ) : (
      <button type="button" className="text-sm font-bold text-indigo-600 dark:text-cyan-400 transition-colors hover:text-indigo-700">
        Edit Profile
      </button>
    )

  return (
    <div
      className={joinClasses(
        'rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0c1626]',
        className,
      )}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
            <UserRoundCog className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Account Details</h2>
        </div>

        {resolvedHeaderAction}
      </div>

      {children}
      {footer}
    </div>
  )
}

export function ProfileDetailsGrid({ children, className = '' }) {
  return <div className={joinClasses('grid gap-y-6 sm:grid-cols-2 sm:gap-x-8', className)}>{children}</div>
}

export function ProfileDetailField({
  label,
  value = '-',
  prominent = false,
  valueClassName = '',
}) {
  const valueClass = prominent
    ? 'mt-1.5 text-2xl font-bold leading-tight text-slate-900 dark:text-white'
    : 'mt-1.5 text-lg font-bold leading-snug text-slate-900 dark:text-white'

  const isPrimitiveValue = typeof value === 'string' || typeof value === 'number'

  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">{label}</p>
      {isPrimitiveValue ? (
        <p className={joinClasses(valueClass, valueClassName)}>{value === '' ? '-' : value}</p>
      ) : (
        value
      )}
    </div>
  )
}

export function ProfileRoleBadge({ label }) {
  return (
    <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
      {label || '-'}
    </span>
  )
}

export function SecurityCard({
  form,
  onSubmit,
  strengthScore,
  strengthLabel,
  submitLabel = 'Update password',
  className = 'xl:col-span-4',
  oldPasswordField = 'old_password',
  newPasswordField = 'new_password',
  twoFactorEnabled = false,
  onTwoFactorToggle = () => {},
}) {
  return (
    <div
      className={joinClasses(
        'rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0c1626]',
        className,
      )}
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Security</h2>
      </div>

      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Old Password</span>
          <input
            type="password"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400 dark:focus:bg-slate-900"
            {...form.register(oldPasswordField, { required: true })}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">New Password</span>
          <input
            type="password"
            placeholder="Min. 8 characters"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400 dark:focus:bg-slate-900"
            {...form.register(newPasswordField, { required: true })}
          />
        </label>

        <div>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((segment) => (
              <div
                key={segment}
                className={joinClasses(
                  'h-1.5 rounded-full transition-colors',
                  segment <= strengthScore ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700',
                )}
              />
            ))}
          </div>
          <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Password strength: {strengthLabel}</p>
        </div>

        <button
          type="submit"
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:brightness-105"
        >
          <Lock className="h-4 w-4" />
          {submitLabel}
        </button>
      </form>

      <div className="mt-8 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-slate-800">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Two-Factor Auth</p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Recommended for security</p>
        </div>
        <button 
          type="button" 
          onClick={onTwoFactorToggle}
          className={joinClasses(
            "flex h-6 w-11 items-center rounded-full p-1 transition-colors duration-200",
            twoFactorEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"
          )}
          aria-label="Two-factor authentication"
        >
          <span 
            className={joinClasses(
              "h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200",
              twoFactorEnabled ? "translate-x-5" : "translate-x-0"
            )} 
          />
        </button>
      </div>
    </div>
  )
}

export function AppearanceCard({ className = 'xl:col-span-4' }) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <div
      className={joinClasses(
        'rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0c1626]',
        className,
      )}
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
          <Palette className="h-5 w-5" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Appearance</h2>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">Dark Mode</p>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Toggle between light and dark themes</p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className={joinClasses(
            'flex h-6 w-11 items-center rounded-full p-1 transition-colors duration-200',
            isDark ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700',
          )}
          aria-label="Toggle dark mode"
        >
          <span
            className={joinClasses(
              'h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200',
              isDark ? 'translate-x-5' : 'translate-x-0',
            )}
          />
        </button>
      </div>
    </div>
  )
}