"use client"

import { BarChart2, CalendarDays, CircleHelp, LogOut, Menu, Search } from 'lucide-react'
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
    return Boolean(
      sessionStorage.getItem('testify_kiosk_mode') === '1' ||
      window.location.search.includes('kiosk=1') ||
      window.location.search.includes('mode=kiosk') ||
      navigator.userAgent.includes('TestifyOS')
    )
  }, [isKioskProp])
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const subtitle = brandSubtitle || `${roleLabel} workspace`
  const resolvedSearchPlaceholder = searchPlaceholder || 'Search modules, users, or reports...'
  const pathname = usePathname()

  const handleLogout = () => {
    setOpen(false)
    logout()
  }

  const displayDate = useMemo(
    () => new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }),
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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_right,_#8ACBD0_0%,_#8ACBD0_100%)] text-[#0F172A] app-shell-root">
      <div className="lg:min-h-screen">
        {!isExamAttempt && !isKiosk && (
          <aside
            className={[
              'fixed inset-y-0 left-0 z-50 flex h-screen w-60 flex-col overflow-y-auto border-r border-[#dde6f7] bg-white/70 dark:bg-[#0c1729]/95 border-r border-[#dde6f7] dark:border-slate-800 py-7 backdrop-blur-2xl transition-transform lg:w-[15.5rem] lg:translate-x-0',
              open ? 'translate-x-0' : '-translate-x-full',
            ].join(' ')}
          >
            <div className="mb-9 flex items-center gap-3 px-5">
              <div
                className={[
                  'flex h-10 w-10 items-center justify-center rounded-xl text-[#f4f1ff] shadow-[0_10px_20px_-10px_rgba(74,64,224,0.6)]',
                  accentClass || 'bg-gradient-to-br from-[#170C79] to-[#56B6C6]',
                ].join(' ')}
              >
                <BarChart2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold leading-none tracking-tight text-[#170C79] dark:text-[#8ACBD0]">Testify</p>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#475569] dark:text-slate-400">{subtitle}</p>
              </div>
            </div>

            <nav className="space-y-1.5 px-4">
              {links.map((item) => {
                const Icon = item.icon
                const isActive = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    onClick={() => setOpen(false)}
                    className={[
                      'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all',
                      isActive
                        ? 'bg-gradient-to-r from-[#170C79] to-[#6a5ef0] font-bold text-white shadow-[0_14px_24px_-18px_rgba(74,64,224,0.9)] hover:shadow-[0_0_0_1px_rgba(74,64,224,0.25),0_18px_30px_-20px_rgba(74,64,224,0.9)]'
                        : 'text-[#475569] dark:text-slate-300 hover:bg-white/40 dark:hover:bg-slate-800/60 hover:text-[#170C79] dark:hover:text-[#8ACBD0] hover:shadow-[0_0_0_1px_rgba(74,64,224,0.2),0_18px_30px_-20px_rgba(74,64,224,0.8)]',
                    ].join(' ')}
                  >
                    <Icon className="h-4 w-4 transition-transform group-hover:scale-110" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>

            {(sidebarFooterLinks.length > 0 || showSidebarLogout) && (
              <div className="mt-auto space-y-1 px-4 pb-3 pt-6">
                {sidebarFooterLinks.map((item) => {
                  const Icon = item.icon
                  const isActive = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)

                  return (
                    <Link
                      key={`${item.to}-${item.label}`}
                      href={item.to}
                      onClick={() => setOpen(false)}
                      className={[
                        'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold transition-all',
                        isActive
                          ? 'bg-gradient-to-r from-[#170C79] to-[#6a5ef0] font-bold text-white shadow-[0_14px_24px_-18px_rgba(74,64,224,0.9)] hover:shadow-[0_0_0_1px_rgba(74,64,224,0.25),0_18px_30px_-20px_rgba(74,64,224,0.9)]'
                          : 'text-[#475569] dark:text-slate-300 hover:bg-white/40 dark:hover:bg-slate-800/60 hover:text-[#170C79] dark:hover:text-[#8ACBD0] hover:shadow-[0_0_0_1px_rgba(74,64,224,0.2),0_18px_30px_-20px_rgba(74,64,224,0.8)]',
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
                    className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] font-semibold text-[#475569] transition-all hover:bg-[#f74b6d]/10 hover:text-[#b41340]"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                )}
              </div>
            )}
          </aside>
        )}

        {open && !isExamAttempt && !isKiosk && (
          <button
            type="button"
            className="fixed inset-0 z-40 bg-[#0f172a]/35 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close sidebar"
          />
        )}

        <div className={[
          "relative flex min-h-screen flex-col overflow-x-hidden",
          !isExamAttempt && !isKiosk ? "lg:ml-[15.5rem]" : ""
        ].join(' ')}>
          <div className="pointer-events-none absolute -right-28 -top-20 hidden h-[28rem] w-[28rem] rounded-full bg-[#170C79]/10 blur-[110px] lg:block" />
          <div className="pointer-events-none absolute bottom-10 left-0 hidden h-64 w-64 rounded-full bg-[#56B6C6]/10 blur-[95px] lg:block" />

          {!isExamAttempt && (
            <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/20 dark:border-slate-800 bg-white/40 dark:bg-[#0c1729]/80 px-4 backdrop-blur-2xl sm:px-5 lg:px-7">
              {isKiosk ? (
                <>
                  <div className="flex items-center gap-3">
                    <div
                      className={[
                        'flex h-10 w-10 items-center justify-center rounded-xl text-[#f4f1ff] shadow-[0_10px_20px_-10px_rgba(74,64,224,0.6)]',
                        accentClass || 'bg-gradient-to-br from-[#170C79] to-[#56B6C6]',
                      ].join(' ')}
                    >
                      <BarChart2 className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="font-heading text-xl font-extrabold leading-none tracking-tight text-[#170C79] dark:text-[#8ACBD0]">Testify OS</p>
                      <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#475569] dark:text-slate-400">Secure Exam Kiosk</p>
                    </div>
                  </div>

                  <div className="ml-auto flex items-center gap-3">
                    <div className="flex items-center gap-2.5 rounded-2xl border border-white/70 bg-white/70 dark:border-slate-700 dark:bg-slate-800/80 px-3.5 py-1.5 shadow-sm">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white bg-gradient-to-br from-[#6e8cff] to-[#170C79] text-xs font-extrabold text-white shadow-sm">
                        {initials || 'ST'}
                      </div>
                      <div className="text-left">
                        <p className="font-heading text-xs font-bold leading-tight text-[#0F172A] dark:text-white">{user?.full_name || 'Student'}</p>
                        <p className="text-[10px] font-semibold text-[#170C79] dark:text-[#8ACBD0]">
                          {user?.roll_number ? `Roll: ${user.roll_number}` : 'Candidate'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-100 dark:hover:bg-rose-900/60 shadow-sm"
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
                    className="rounded-xl border border-slate-200/70 bg-white p-2 text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
                    onClick={() => setOpen(true)}
                    aria-label="Open sidebar"
                  >
                    <Menu className="h-5 w-5" />
                  </button>

                  <div className="hidden max-w-md flex-1 items-center rounded-2xl border border-slate-200/60 bg-white/80 dark:border-slate-700 dark:bg-slate-800/80 px-4 py-2.5 shadow-sm transition-all focus-within:border-[#170C79]/40 dark:focus-within:border-[#8ACBD0]/40 focus-within:ring-4 focus-within:ring-[#170C79]/5 sm:flex">
                    <Search className="mr-3 h-5 w-5 text-[#475569]" />
                    <input
                      type="text"
                      placeholder={resolvedSearchPlaceholder}
                      className="w-full border-none bg-transparent text-sm font-medium text-[#0F172A] dark:text-white outline-none placeholder:text-[#475569]/80 dark:placeholder:text-slate-400"
                    />
                  </div>

                  <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:gap-4">
                    <ThemeToggleButton compact />

                    <NotificationBell />

                    <button
                      type="button"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/60 bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-all hover:border-[#170C79]/30 hover:text-[#170C79] dark:hover:text-[#8ACBD0]"
                      aria-label="Help"
                    >
                      <CircleHelp className="h-4 w-4" />
                    </button>

                    <div className="hidden h-10 w-px bg-slate-200 lg:block" />

                    <div className="hidden rounded-2xl border border-white/70 bg-white/60 dark:border-slate-700 dark:bg-slate-800/80 px-4 py-2 text-sm font-bold text-[#170C79] dark:text-[#8ACBD0] shadow-sm md:flex md:items-center md:gap-2">
                      <CalendarDays className="h-4 w-4" />
                      {displayDate}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="hidden text-right sm:block">
                        <p className="font-heading text-[15px] font-bold leading-tight text-[#0F172A] dark:text-white">{user?.full_name || 'User'}</p>
                        <p className="text-[11px] font-bold capitalize tracking-tight text-[#170C79] dark:text-[#8ACBD0]">{user?.role || roleLabel} workspace</p>
                      </div>
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-white bg-gradient-to-br from-[#6e8cff] to-[#170C79] text-xs font-extrabold text-white shadow-md">
                        {initials || 'US'}
                      </div>
                    </div>

                    {showHeaderLogout && (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs font-bold text-[#475569] dark:text-slate-300 transition-colors hover:text-[#1e293b] dark:hover:text-white lg:inline-flex"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    )}
                  </div>
                </>
              )}
            </header>
          )}

          <main className={["relative z-10 flex-1 page-content-reveal", !isExamAttempt ? "p-4 sm:p-5 lg:p-6" : ""].join(' ')}>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

export default AppShell
