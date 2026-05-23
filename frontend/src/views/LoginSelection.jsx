"use client"

import { useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  FileEdit,
  GraduationCap,
  KeyRound,
  LifeBuoy,
  Settings2,
} from 'lucide-react'

function LoginSelection() {
  const router = useRouter()
  const [clickCount, setClickCount] = useState(0)
  const clickTimeout = useRef(null)

  const handleBrandClick = (e) => {
    e.preventDefault()
    
    // Clear existing timeout
    if (clickTimeout.current) clearTimeout(clickTimeout.current)
    
    const newCount = clickCount + 1
    setClickCount(newCount)
    
    if (newCount >= 10) {
      setClickCount(0)
      router.push('/god-login')
      return
    }

    // Reset counter if no click for 3 seconds
    clickTimeout.current = setTimeout(() => {
      setClickCount(0)
    }, 3000)
  }

  return (
    <div className="auth-page min-h-screen bg-[#8ACBD0] text-[#0F172A]">
      <nav className="fixed top-0 z-50 w-full bg-white/90 backdrop-blur-xl shadow-[0_12px_30px_rgba(4,14,31,0.06)]">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
          <div className="flex items-center gap-8">
            <div 
              onClick={handleBrandClick}
              className="flex cursor-pointer select-none items-center gap-2 text-3xl font-black tracking-tight text-[#170C79]"
            >
              <GraduationCap className="h-8 w-8" />
              <span>Testify</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a href="#signin-options" className="border-b-2 border-[#170C79] px-2 py-1 text-sm font-bold text-[#170C79]">Sign In</a>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-7xl px-6 pb-20 pt-32 lg:px-8">
        <header className="mb-16 text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-[#0F172A]">Choose your entry point</h1>
          <p className="mx-auto mt-4 max-w-2xl text-xl text-[#475569]">
            Welcome back to Testify Assessment Systems. Please select your role to proceed to the secure login portal.
          </p>
        </header>

        <div id="signin-options" className="mb-20 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
          <article className="rounded-xl border border-[#8ACBD0] bg-white/70 p-8 text-center backdrop-blur-sm transition-all duration-300 hover:bg-white">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#170C79]/10 text-[#170C79]">
              <Settings2 className="h-8 w-8" />
            </div>
            <h3 className="mb-3 text-2xl font-bold text-[#0F172A]">Admin auth</h3>
            <p className="mb-8 min-h-[96px] text-[#475569]">Configure institution settings, manage licenses, and oversee global system health.</p>
            <Link href="/admin-login" className="block w-full rounded-xl bg-gradient-to-br from-[#170C79] to-[#9795ff] py-3 font-semibold text-white shadow-lg shadow-[#170C79]/20 transition-opacity hover:opacity-90">
              Enter portal
            </Link>
          </article>

          <article className="rounded-xl border border-[#8ACBD0] bg-white/70 p-8 text-center backdrop-blur-sm transition-all duration-300 hover:bg-white">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#56B6C6]/12 text-[#56B6C6]">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h3 className="mb-3 text-2xl font-bold text-[#0F172A]">Teacher login</h3>
            <p className="mb-8 min-h-[96px] text-[#475569]">Create assessments, grade responses, and analyze student performance metrics.</p>
            <Link href="/teacher-login" className="portal-entry-secondary block w-full rounded-xl bg-[#d6def4] py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#c9d3f0]">
              Enter portal
            </Link>
          </article>

          <article className="rounded-xl border border-[#8ACBD0] bg-white/70 p-8 text-center backdrop-blur-sm transition-all duration-300 hover:bg-white">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#53ddfc]/25 text-[#006576]">
              <FileEdit className="h-8 w-8" />
            </div>
            <h3 className="mb-3 text-2xl font-bold text-[#0F172A]">Student login</h3>
            <p className="mb-8 min-h-[96px] text-[#475569]">Take scheduled exams, view results, and access personal learning resources.</p>
            <Link href="/student-login" className="portal-entry-secondary block w-full rounded-xl bg-[#d6def4] py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#c9d3f0]">
              Enter portal
            </Link>
          </article>
        </div>

        <section className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl bg-[#8ACBD0] p-10 text-center">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#170C79]/5 blur-3xl" />
          <h4 className="mb-2 text-2xl font-bold text-[#0F172A]">Trouble signing in?</h4>
          <p className="mb-8 text-[#475569]">Can't remember your password or experiencing technical issues? Our team is here to help.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/forgot-password" className="flex items-center gap-2 rounded-xl border border-[#475569]/30 bg-white px-6 py-3 font-semibold text-[#170C79] transition-colors hover:bg-[#8ACBD0]">
              <KeyRound className="h-4 w-4" />
              Recover Password
            </Link>
            <button type="button" className="flex items-center gap-2 rounded-xl border border-[#475569]/30 bg-white px-6 py-3 font-semibold text-[#0F172A] transition-colors hover:bg-[#8ACBD0]">
              <LifeBuoy className="h-4 w-4" />
              Support Desk
            </button>
          </div>
        </section>
      </main>

      <footer id="resources" className="mt-auto w-full bg-[#EFE3CA] py-12 text-sm">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <span className="mb-4 block text-xl font-black text-[#0F172A]">Testify</span>
            <p className="max-w-xs leading-relaxed text-[#475569]">The gold standard in digital assessment systems, empowering educational excellence across the globe.</p>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-bold uppercase tracking-widest text-[#0F172A]">Platform</h5>
            <div className="flex flex-col gap-2">
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">Security</button>
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">Status</button>
            </div>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-bold uppercase tracking-widest text-[#0F172A]">Legal</h5>
            <div className="flex flex-col gap-2">
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">Privacy Policy</button>
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">Terms of Service</button>
            </div>
          </div>

          <div>
            <h5 className="mb-4 text-xs font-bold uppercase tracking-widest text-[#0F172A]">Support</h5>
            <div className="flex flex-col gap-2">
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">Contact Support</button>
              <button type="button" className="w-fit text-[#475569] underline underline-offset-4 transition-colors hover:text-[#170C79]">API Documentation</button>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-slate-200 px-6 pt-8 text-center text-[#475569] lg:px-8">
          <p>© 2026 Testify Assessment Systems. All rights reserved</p>
        </div>
      </footer>
    </div>
  )
}

export default LoginSelection