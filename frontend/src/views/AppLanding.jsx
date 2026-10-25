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

export default function AppLanding() {
  const router = useRouter()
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-hidden font-sans">
      {/* Background glowing gradients for a modern native app feel */}
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-indigo-600/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/4 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Mobile Bar */}
      <header className="pt-8 px-6 pb-4 flex items-center justify-between z-10">
        <div 
          onClick={handleLogoTap} 
          className="flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform"
        >
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-black tracking-tight text-white block leading-none">Testify</span>
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Mobile</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Proctor Secure</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="px-6 py-4 flex-1 flex flex-col justify-center max-w-md mx-auto w-full z-10">
        {/* App Hero Badge */}
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-4">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            <span>Official Examination App</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-white leading-tight">
            Secure Assessment <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-300 to-teal-300">
              Made Mobile
            </span>
          </h1>
          <p className="mt-2.5 text-sm text-slate-400 leading-relaxed max-w-xs mx-auto">
            Take scheduled exams, view real-time scores, and practice with AI-proctored verification.
          </p>
        </div>

        {/* Portal Entry Cards */}
        <div className="space-y-3.5 w-full">
          {/* Student Portal (Primary) */}
          <Link
            href="/student-login"
            className="group block w-full p-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 active:scale-[0.98] transition-all shadow-xl shadow-indigo-600/25 border border-indigo-400/20"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center text-white backdrop-blur-sm group-hover:scale-105 transition-transform">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <div className="text-base font-bold text-white flex items-center gap-1.5">
                    Student Portal
                    <span className="text-[10px] font-semibold bg-white/20 text-white px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  </div>
                  <p className="text-xs text-indigo-100/80 mt-0.5">
                    Start exam, review grades & practice
                  </p>
                </div>
              </div>
              <div className="h-8 w-8 rounded-full bg-white/15 flex items-center justify-center text-white group-hover:translate-x-1 transition-transform">
                <ArrowRight className="h-4 w-4" />
              </div>
            </div>
          </Link>

          {/* Teacher Portal */}
          <Link
            href="/teacher-login"
            className="group block w-full p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-800/80 active:scale-[0.98] transition-all border border-slate-800 backdrop-blur-md"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="h-12 w-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform">
                  <BookOpenCheck className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <div className="text-base font-bold text-slate-100">
                    Teacher Portal
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Evaluate papers & oversee sessions
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-slate-500 group-hover:text-slate-300 group-hover:translate-x-1 transition-all" />
            </div>
          </Link>

          {/* Institutional Admin */}
          <Link
            href="/admin-login"
            className="group block w-full p-3.5 rounded-2xl bg-slate-900/50 hover:bg-slate-800/50 active:scale-[0.98] transition-all border border-slate-800/80"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                  <School className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-200">
                    Institution Admin
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Manage workspace, faculty & seats
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all" />
            </div>
          </Link>
        </div>

        {/* Security / Readiness Checklist Bar */}
        <div className="mt-6 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/70 backdrop-blur-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
            Security & Proctoring Ready
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 bg-slate-800/50 p-1.5 rounded-lg">
              <Camera className="h-3.5 w-3.5 text-teal-400 shrink-0" />
              <span className="truncate">AI Camera</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/50 p-1.5 rounded-lg">
              <Lock className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">Anti-Cheat</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/50 p-1.5 rounded-lg">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">Lockdown</span>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom App Footer */}
      <footer className="py-4 px-6 text-center z-10 border-t border-slate-900/80">
        <p className="text-[11px] text-slate-500 font-medium">
          Testify Mobile v1.0.0 • Protected by Testify Secure Systems
        </p>
      </footer>
    </div>
  )
}
