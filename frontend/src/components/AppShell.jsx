"use client"

import { BarChart2, CalendarDays, CircleHelp, LogOut, Menu, Search, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'
import ThemeToggleButton from './ThemeToggleButton'

function AppShell({
  roleLabel,
  accentClass,
  links,
  brandSubtitle,
  searchPlaceholder,
  sidebarFooterLinks = [],
  showSidebarLogout = false,
  showHeaderLogout = true,
  isKiosk: isKioskProp,
  children,
}) {
  const isKiosk = useMemo(() => {
    if (isKioskProp !== undefined) return isKioskProp
    if (typeof window === 'undefined') return false
    const ua = navigator.userAgent || ''
    return Boolean(ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua))
  }, [isKioskProp])
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const subtitle = brandSubtitle || `${roleLabel} workspace`
  const resolvedSearchPlaceholder = searchPlaceholder || 'Search exams, questions, or analytics...'
  const pathname = usePathname()

  const handleLogout = () => {
    setOpen(false)
    logout()
  }

  const displayDate = useMemo(
    () => new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    [],
  )

  const initials = useMemo(() => {
    const fullName = user?.full_name || 'User'
    return fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('')
  }, [user?.full_name])

  const isExamAttempt = pathname?.includes('/attempt')

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070d18] dark:text-[#f8fafc] transition-colors duration-200 app-shell-root">
      <div className="lg:min-h-screen">
        {!isExamAttempt && !isKiosk && (
          <aside
            className={[
              'fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col overflow-y-auto border-r border-slate-200/80 bg-white/90 py-7 backdrop-blur-2xl transition-transform dark:border-slate-800/80 dark:bg-[#0c1626]/95 lg:w-[16rem] lg:translate-x-0',
              open ? 'translate-x-0' : '-translate-x-full',
            ].join(' ')}
          >
            {/* Sidebar Brand Header */}
            <div className="mb-8 flex items-center gap-3 px-5">
              <div
                className={[
                  'flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-lg shadow-indigo-600/20',
                  accentClass || 'bg-gradient-to-br from-indigo-600 to-cyan-500',
                ].join(' ')}
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-xl font-black leading-none tracking-tight text-slate-900 dark:text-white">
                  Testify
                </p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-cyan-400">
                  {subtitle}
                </p>
              </div>
            </div>

            {/* Main Navigation Links */}
            <nav className="space-y-1 px-3.5">
              {links.map((item) => {
                const Icon = item.icon
                const isActive = item.end
                  ? pathname === item.to
                  : pathname === item.to || pathname.startsWith(`${item.to}/`)
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    onClick={() => setOpen(false)}
                    className={[
                      'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all',
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 font-extrabold text-white shadow-md shadow-indigo-600/25'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white',
                    ].join(' ')}
                  >
                    <Icon className="h-4 w-4 transition-transform group-hover:scale-110" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            {/* Sidebar Footer Links */}
            {(sidebarFooterLinks.length > 0 || showSidebarLogout) && (
              <div className="mt-auto space-y-1 border-t border-slate-100 px-3.5 pt-4 pb-2 dark:border-slate-800/70">
                {sidebarFooterLinks.map((item) => {
                  const Icon = item.icon
                  const isActive = item.end
                    ? pathname === item.to
                    : pathname === item.to || pathname.startsWith(`${item.to}/`)

                  return (
                    <Link
                      key={`${item.to}-${item.label}`}
                      href={item.to}
                      onClick={() => setOpen(false)}
                      className={[
                        'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all',
                        isActive
                          ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 font-extrabold text-white shadow-md shadow-indigo-600/25'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white',
                      ].join(' ')}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  )
                })}

                {showSidebarLogout && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold text-rose-600 transition-all hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                )}
              </div>
            )}
          </aside>
        )}

        {/* Mobile Backdrop */}
        {open && !isExamAttempt && !isKiosk && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close sidebar"
          />
        )}

        {/* Content Wrapper */}
        <div
          className={[
            'relative flex min-h-screen flex-col overflow-x-hidden',
            !isExamAttempt && !isKiosk ? 'lg:ml-[16rem]' : '',
          ].join(' ')}
        >
          {/* Subtle Ambient Background Gradients */}
          <div className="pointer-events-none absolute -top-24 -right-24 hidden h-96 w-96 rounded-full bg-indigo-500/5 blur-3xl dark:bg-indigo-500/10 lg:block" />
          <div className="pointer-events-none absolute bottom-10 left-0 hidden h-80 w-80 rounded-full bg-cyan-500/5 blur-3xl dark:bg-cyan-500/10 lg:block" />

          {/* Sticky Top Header */}
          {!isExamAttempt && (
            <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl sm:px-6 dark:border-slate-800/80 dark:bg-[#0c1626]/80">
              {isKiosk ? (
                <>
                  <div className="flex items-center gap-3">
                    <div
                      className={[
                        'flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-md shadow-indigo-600/20',
                        accentClass || 'bg-gradient-to-br from-indigo-600 to-cyan-500',
                      ].join(' ')}
                    >
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-heading text-lg font-black leading-none tracking-tight text-slate-900 dark:text-white">
                        Testify OS
                      </p>
                      <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
                        Secure Examination Terminal
                      </p>
                    </div>
                  </div>

                  <div className="ml-auto flex items-center gap-3">
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-black text-white">
                        {initials || 'ST'}
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold leading-tight text-slate-900 dark:text-white">
                          {user?.full_name || 'Candidate'}
                        </p>
                        <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {user?.roll_number ? `Roll: ${user.roll_number}` : 'Verified'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60"
                      aria-label="Logout"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
                    onClick={() => setOpen(true)}
                    aria-label="Open sidebar"
                  >
                    <Menu className="h-5 w-5" />
                  </button>

                  {/* Search Bar */}
                  <div className="hidden max-w-md flex-1 items-center rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-xs transition-all focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 dark:border-slate-800 dark:bg-slate-900/60 dark:focus-within:border-indigo-400 dark:focus-within:bg-slate-900 sm:flex">
                    <Search className="mr-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder={resolvedSearchPlaceholder}
                      className="w-full border-none bg-transparent text-xs font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                    />
                  </div>

                  {/* Header Right Controls */}
                  <div className="ml-auto flex items-center gap-2 sm:gap-3">
                    <ThemeToggleButton compact />

                    <NotificationBell />

                    <div className="hidden h-6 w-px bg-slate-200 dark:bg-slate-800 lg:block" />

                    <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:flex">
                      <CalendarDays className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400" />
                      <span>{displayDate}</span>
                    </div>

                    {/* User Profile Pill */}
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-[11px] font-black text-white">
                        {initials || 'US'}
                      </div>
                      <div className="hidden text-left sm:block">
                        <p className="text-xs font-bold leading-tight text-slate-900 dark:text-white">
                          {user?.full_name || 'User'}
                        </p>
                        <p className="text-[10px] font-semibold capitalize text-indigo-600 dark:text-cyan-400">
                          {user?.role || roleLabel}
                        </p>
                      </div>
                    </div>

                    {showHeaderLogout && (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 lg:inline-flex"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </header>
          )}

          {/* Main View Area */}
          <main className={['relative z-10 flex-1 page-content-reveal', !isExamAttempt ? 'p-4 sm:p-6 lg:p-8' : ''].join(' ')}>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

export default AppShell
