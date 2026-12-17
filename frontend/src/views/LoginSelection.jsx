"use client"

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  GraduationCap,
  KeyRound,
  LifeBuoy,
  Settings2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import ThemeToggleButton from '../components/ThemeToggleButton'

function LoginSelection() {
  const router = useRouter()
  const [clickCount, setClickCount] = useState(0)
  const clickTimeout = useRef(null)

  const handleBrandClick = (e) => {
    e.preventDefault()
    if (clickTimeout.current) clearTimeout(clickTimeout.current)
    const newCount = clickCount + 1
    setClickCount(newCount)

    if (newCount >= 10) {
      setClickCount(0)
      router.push('/god-login')
      return
    }

    clickTimeout.current = setTimeout(() => {
      setClickCount(0)
    }, 3000)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#f8fafc]">
      {/* Sticky Navigation */}
      <nav className="fixed top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xl shadow-sm dark:border-slate-800/80 dark:bg-[#0b1322]/90">
        <div className="mx-auto flex h-18 w-full max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div
            onClick={handleBrandClick}
            className="flex cursor-pointer select-none items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900 dark:text-white"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-md shadow-indigo-600/20">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span>Testify</span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggleButton compact />
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Back to Overview
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Role Selection Area */}
      <main className="mx-auto w-full max-w-7xl px-6 pb-20 pt-36 lg:px-8">
        <header className="mb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
            <ShieldCheck className="h-4 w-4" />
            Secure Authentication Gateway
          </div>
          <h1 className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
            Choose Your Entry Point
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-300">
            Welcome to the Testify Assessment Ecosystem. Select your authorized academic role to proceed to your dedicated portal.
          </p>
        </header>

        {/* 3 Role Cards */}
        <div className="mb-20 grid grid-cols-1 gap-8 md:grid-cols-3 max-w-5xl mx-auto">
          {/* Admin Card */}
          <article className="group relative rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition-transform group-hover:scale-105 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Settings2 className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">Institution Admin</h3>
            <p className="mb-8 min-h-[60px] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Manage academic departments, candidate rosters, faculty roles, and institutional examination schedules.
            </p>
            <Link
              href="/admin-login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-indigo-600/25 transition-all hover:scale-[1.02]"
            >
              Enter Admin Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </article>

          {/* Teacher Card */}
          <article className="group relative rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 transition-transform group-hover:scale-105 dark:bg-purple-950/60 dark:text-purple-400">
              <UserCheck className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">Faculty & Invigilation</h3>
            <p className="mb-8 min-h-[60px] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Build exam papers with AI, supervise live student video streams, inspect violation evidence, and grade responses.
            </p>
            <Link
              href="/teacher-login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-purple-600/25 transition-all hover:scale-[1.02]"
            >
              Enter Faculty Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </article>

          {/* Student Card */}
          <article className="group relative rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600 transition-transform group-hover:scale-105 dark:bg-cyan-950/60 dark:text-cyan-400">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-slate-900 dark:text-white">Candidate Testing</h3>
            <p className="mb-8 min-h-[60px] text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Access scheduled computer-based assessments, view question palettes, review timers, and check results scorecards.
            </p>
            <Link
              href="/student-login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-cyan-600/25 transition-all hover:scale-[1.02]"
            >
              Enter Candidate Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        </div>

        {/* Support & Recovery Box */}
        <section className="relative mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#0c1626]">
          <h4 className="text-xl font-bold text-slate-900 dark:text-white">Need Authentication Assistance?</h4>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            If you have forgotten your password or are experiencing technical difficulties entering the exam session, use self-service recovery below.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-bold text-indigo-700 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-cyan-400 dark:hover:bg-slate-700"
            >
              <KeyRound className="h-4 w-4" />
              Reset Password
            </Link>
          </div>
        </section>
      </main>

      {/* Modern Footer */}
      <footer className="mt-auto w-full border-t border-slate-200 bg-white py-8 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#050a12] dark:text-slate-400">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-6 md:flex-row lg:px-8">
          <p>© 2026 Testify. Licensed under AGPLv3.</p>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/terms" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Terms &amp; Conditions</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors">Privacy Policy</Link>
            <span>•</span>
            <a
              href={process.env.NEXT_PUBLIC_SOURCE_URL || 'https://www.gnu.org/licenses/agpl-3.0.txt'}
              target="_blank"
              rel="noreferrer"
              className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors"
            >
              Source Code (AGPLv3)
            </a>
          </div>
          <div className="flex items-center gap-2 font-semibold text-indigo-600 dark:text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            <span>High-Security Examination Environment</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LoginSelection
