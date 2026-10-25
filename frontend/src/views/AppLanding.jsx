"use client"

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  GraduationCap,
  BookOpenCheck,
  ShieldCheck,
  ArrowRight,
  School,
  Lock,
  Camera,
  Sparkles,
  ChevronRight,
  CheckCircle,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import ThemeToggleButton from '../components/ThemeToggleButton'

export default function AppLanding() {
  const router = useRouter()
  const { isDark } = useTheme()
  const [clickCount, setClickCount] = useState(0)

  // Hidden tap-counter on logo for God Mode login (like in web)
  const handleLogoTap = () => {
    const next = clickCount + 1
    if (next >= 7) {
      setClickCount(0)
      router.push('/god-login')
      return
    }
    setClickCount(next)
  }

  return (
    <div
      className={`min-h-screen flex flex-col justify-between relative overflow-hidden font-sans transition-colors duration-200 ${
        isDark
          ? 'bg-gradient-to-b from-[#0b1322] via-[#0d182b] to-[#060f1f] text-[#e8efff]'
          : 'bg-gradient-to-b from-[#e5f4f5] via-[#f0f8f9] to-[#e8f5f6] text-[#0F172A]'
      }`}
    >
      {/* Background glowing ambient gradients matching Testify brand mist & navy */}
      <div
        className={`absolute -top-32 -left-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isDark ? 'bg-indigo-600/20' : 'bg-[#8ACBD0]/40'
        }`}
      />
      <div
        className={`absolute top-1/3 -right-32 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isDark ? 'bg-[#170C79]/40' : 'bg-[#170C79]/10'
        }`}
      />
      <div
        className={`absolute -bottom-32 left-1/4 w-96 h-96 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isDark ? 'bg-teal-500/15' : 'bg-[#8ACBD0]/30'
        }`}
      />

      {/* Top Mobile Bar */}
      <header className="pt-8 px-6 pb-4 flex items-center justify-between z-10">
        <div
          onClick={handleLogoTap}
          className="flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#170C79] to-[#56B6C6] flex items-center justify-center shadow-lg shadow-[#170C79]/25 text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <span
              className={`text-xl font-black tracking-tight block leading-none ${
                isDark ? 'text-white' : 'text-[#170C79]'
              }`}
            >
              Testify
            </span>
            <span className="text-[10px] font-bold text-[#56B6C6] uppercase tracking-widest">
              Mobile
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Theme Toggle Button */}
          <ThemeToggleButton compact />

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              isDark
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Proctor Secure</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="px-6 py-4 flex-1 flex flex-col justify-center max-w-md mx-auto w-full z-10">
        {/* App Hero Badge */}
        <div className="mb-6 text-center">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-4 border ${
              isDark
                ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
                : 'bg-[#170C79]/10 border-[#170C79]/20 text-[#170C79]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Official Examination App</span>
          </div>

          <h1
            className={`text-3xl font-extrabold tracking-tight leading-tight ${
              isDark ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            Secure Assessment <br />
            <span
              className={
                isDark
                  ? 'text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-300 to-teal-300'
                  : 'text-transparent bg-clip-text bg-gradient-to-r from-[#170C79] via-[#2518a8] to-[#0d9488]'
              }
            >
              Made Mobile
            </span>
          </h1>
          <p
            className={`mt-2.5 text-sm leading-relaxed max-w-xs mx-auto ${
              isDark ? 'text-slate-300' : 'text-[#475569]'
            }`}
          >
            Take scheduled exams, view real-time scores, and practice with AI-proctored verification.
          </p>
        </div>

        {/* Portal Entry Cards */}
        <div className="space-y-3.5 w-full">
          {/* Student Portal (Primary) */}
          <Link
            href="/student-login"
            className="group block w-full p-4 rounded-2xl bg-gradient-to-r from-[#170C79] via-[#1f129c] to-[#2518a8] hover:from-[#11085c] hover:to-[#170C79] active:scale-[0.98] transition-all shadow-xl shadow-[#170C79]/25 border border-indigo-400/25 text-white"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-xl bg-white/15 flex items-center justify-center text-white backdrop-blur-sm group-hover:scale-105 transition-transform">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <div className="text-base font-bold text-white flex items-center gap-1.5">
                    Student Portal
                    <span className="text-[10px] font-semibold bg-white/25 text-white px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  </div>
                  <p className="text-xs text-indigo-100/90 mt-0.5">
                    Start exam, review grades & practice
                  </p>
                </div>
              </div>
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center text-white group-hover:translate-x-1 transition-transform">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </Link>

          {/* Teacher Portal */}
          <Link
            href="/teacher-login"
            className={`group block w-full p-4 rounded-2xl active:scale-[0.98] transition-all border shadow-sm backdrop-blur-md ${
              isDark
                ? 'bg-[#111e33]/90 hover:bg-[#162540] border-slate-700/60 text-[#e8efff]'
                : 'bg-white/95 hover:bg-white border-[#8ACBD0]/50 text-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div
                  className={`h-12 w-12 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform border ${
                    isDark
                      ? 'bg-purple-500/15 border-purple-500/30 text-purple-300'
                      : 'bg-[#170C79]/10 border-[#170C79]/15 text-[#170C79]'
                  }`}
                >
                  <BookOpenCheck className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <div
                    className={`text-base font-bold ${
                      isDark ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    Teacher Portal
                  </div>
                  <p
                    className={`text-xs mt-0.5 ${
                      isDark ? 'text-slate-300' : 'text-[#475569]'
                    }`}
                  >
                    Evaluate papers & oversee sessions
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`h-5 w-5 group-hover:translate-x-1 transition-all ${
                  isDark
                    ? 'text-slate-400 group-hover:text-white'
                    : 'text-[#475569] group-hover:text-[#170C79]'
                }`}
              />
            </div>
          </Link>

          {/* Institutional Admin */}
          <Link
            href="/admin-login"
            className={`group block w-full p-3.5 rounded-2xl active:scale-[0.98] transition-all border shadow-sm ${
              isDark
                ? 'bg-[#111e33]/70 hover:bg-[#162540] border-slate-700/50 text-[#e8efff]'
                : 'bg-white/85 hover:bg-white border-[#8ACBD0]/40 text-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`h-9 w-9 rounded-lg flex items-center justify-center border ${
                    isDark
                      ? 'bg-teal-500/15 border-teal-500/30 text-teal-300'
                      : 'bg-[#0d9488]/10 border-[#0d9488]/15 text-[#0d9488]'
                  }`}
                >
                  <School className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <div
                    className={`text-sm font-semibold ${
                      isDark ? 'text-white' : 'text-[#0F172A]'
                    }`}
                  >
                    Institution Admin
                  </div>
                  <p
                    className={`text-[11px] ${
                      isDark ? 'text-slate-300' : 'text-[#475569]'
                    }`}
                  >
                    Manage workspace, faculty & seats
                  </p>
                </div>
              </div>
              <ChevronRight
                className={`h-4 w-4 group-hover:translate-x-0.5 transition-all ${
                  isDark
                    ? 'text-slate-400 group-hover:text-white'
                    : 'text-[#475569] group-hover:text-[#170C79]'
                }`}
              />
            </div>
          </Link>
        </div>

        {/* Security / Readiness Checklist Bar */}
        <div
          className={`mt-6 p-3.5 rounded-xl border backdrop-blur-sm shadow-sm ${
            isDark
              ? 'bg-[#111e33]/90 border-slate-700/60 text-[#e8efff]'
              : 'bg-white/95 border-[#8ACBD0]/40 text-[#0F172A]'
          }`}
        >
          <div
            className={`text-[11px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1.5 ${
              isDark ? 'text-slate-300' : 'text-[#170C79]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#56B6C6]" />
            Security & Proctoring Ready
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div
              className={`flex items-center gap-1.5 p-1.5 rounded-lg font-medium ${
                isDark ? 'bg-slate-800/80 text-slate-200' : 'bg-slate-100/90 text-slate-800'
              }`}
            >
              <Camera className="h-3.5 w-3.5 text-teal-500 shrink-0" />
              <span className="truncate">AI Camera</span>
            </div>
            <div
              className={`flex items-center gap-1.5 p-1.5 rounded-lg font-medium ${
                isDark ? 'bg-slate-800/80 text-slate-200' : 'bg-slate-100/90 text-slate-800'
              }`}
            >
              <Lock className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
              <span className="truncate">Anti-Cheat</span>
            </div>
            <div
              className={`flex items-center gap-1.5 p-1.5 rounded-lg font-medium ${
                isDark ? 'bg-slate-800/80 text-slate-200' : 'bg-slate-100/90 text-slate-800'
              }`}
            >
              <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span className="truncate">Lockdown</span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom App Footer */}
      <footer
        className={`py-4 px-6 text-center z-10 border-t ${
          isDark
            ? 'border-slate-800/80 text-slate-400'
            : 'border-[#8ACBD0]/30 text-[#475569]'
        }`}
      >
        <p className="text-[11px] font-semibold">
          Testify Mobile v1.0.0 • Protected by Testify Secure Systems
        </p>
      </footer>
    </div>
  )
}
