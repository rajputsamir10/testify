"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../context/AuthContext'
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Cpu,
  Eye,
  GraduationCap,
  HardDrive,
  Layers,
  Lock,
  Monitor,
  RefreshCw,
  RotateCcw,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Users2,
  Video,
  WifiOff,
  Zap,
} from 'lucide-react'
import { godAPI } from '../api/godAPI'
import ThemeToggleButton from '../components/ThemeToggleButton'

const defaultPlans = [
  {
    name: 'Starter',
    price_inr: 0,
    period: 'Forever Free',
    description: 'Perfect for individual educators and academic departments.',
    features: [
      'Up to 5 Faculty Members',
      '100 Registered Candidates',
      'Standard CBT Interface',
      'AI Question Builder',
      'Automated Objective Grading',
    ],
    cta_text: 'Start Free',
    is_featured: false,
  },
  {
    name: 'Institutional Pro',
    price_inr: 12000,
    period: '/month',
    description: 'For colleges, testing centers, and professional certification boards.',
    features: [
      '50 Faculty & Invigilators',
      '1,000 Active Candidates',
      'Unlimited Concurrent Exams',
      'Edge AI Proctoring (Phone & Face)',
      'Live Invigilator Command Center',
      'Incident Evidence Vault',
      'Instant Departmental Analytics',
    ],
    cta_text: 'Deploy Pro',
    is_featured: true,
  },
  {
    name: 'Enterprise Campus',
    price_inr: 0,
    period: 'Custom Licensing',
    description: 'For large universities and national examination authorities.',
    features: [
      'Unlimited Faculty & Candidates',
      'Testify OS Bare-Metal ISO / PXE',
      'Kernel-Level Hardware Port Lockdown',
      '20-Second Rapid Shift Turnover',
      'Dedicated On-Premise Relay Option',
      '24/7 Priority Support & SLA',
    ],
    cta_text: 'Contact Institutional Sales',
    is_featured: false,
  },
]

export default function Landing() {
  const router = useRouter()
  const { isAuthenticated, user } = useAuth()
  const [plans, setPlans] = useState(defaultPlans)
  const [activeTab, setActiveTab] = useState('kiosk') // 'kiosk' | 'monitor' | 'builder'

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data } = await godAPI.getPublicPlans()
        if (data && data.length > 0) {
          setPlans(data)
        }
      } catch (error) {
        // Fallback to default institutional plans gracefully
      }
    }
    fetchPlans()
  }, [])

  const handlePlanAction = (plan) => {
    if (!isAuthenticated) {
      router.push('/login-selection')
      return
    }
    if (user?.role === 'admin') {
      router.push('/admin/organization')
      return
    }
    router.push('/login-selection')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#e8efff]">
      {/* ── Sticky Top Navigation Bar ── */}
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1322]/90">
        <nav className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-600/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="leading-none">Testify</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-cyan-400">
                Secure CBT Ecosystem
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="transition hover:text-indigo-600 dark:hover:text-cyan-400">Features</a>
            <a href="#testify-os" className="transition hover:text-indigo-600 dark:hover:text-cyan-400">Testify OS</a>
            <a href="#proctoring" className="transition hover:text-indigo-600 dark:hover:text-cyan-400">AI Proctoring</a>
            <a href="#portals" className="transition hover:text-indigo-600 dark:hover:text-cyan-400">Portals</a>
            <a href="#pricing" className="transition hover:text-indigo-600 dark:hover:text-cyan-400">Licensing</a>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggleButton compact />
            <Link
              href="/login-selection"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-indigo-600/25 transition-all hover:shadow-lg hover:shadow-indigo-600/40"
            >
              Exam Portal Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* ── HERO SECTION ── */}
        <section className="relative overflow-hidden px-6 pt-20 pb-28">
          <div className="pointer-events-none absolute -top-40 -right-40 h-[550px] w-[550px] rounded-full bg-indigo-500/10 blur-[130px]" />
          <div className="pointer-events-none absolute -bottom-40 -left-40 h-[550px] w-[550px] rounded-full bg-cyan-500/10 blur-[130px]" />

          <div className="mx-auto max-w-7xl">
            <div className="text-center">
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-4 py-1.5 text-xs font-bold tracking-wide text-indigo-700 shadow-sm backdrop-blur dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                <Shield className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
                <span>Institutional-Grade Computer-Based Testing & Proctoring</span>
                <span className="hidden sm:inline text-indigo-400 dark:text-indigo-500">•</span>
                <span className="hidden sm:inline font-mono text-[11px] text-indigo-600 dark:text-cyan-400">Air-Gapped & Cloud Ready</span>
              </div>

              {/* Main Headline */}
              <h1 className="mt-8 text-4xl font-black tracking-tight sm:text-6xl lg:text-7xl">
                Tamper-Proof Examinations. <br />
                <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 bg-clip-text text-transparent">
                  Zero Integrity Compromise.
                </span>
              </h1>

              {/* Subheading */}
              <p className="mx-auto mt-6 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                The unified assessment platform built for universities, colleges, and testing centers.
                Featuring kernel-level hardware lockdown with Testify OS, edge AI proctoring, zero-latency live invigilation,
                and rapid multi-shift candidate turnover.
              </p>

              {/* CTA Buttons */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/login-selection"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-8 py-4 text-sm font-extrabold text-white shadow-xl shadow-indigo-600/30 transition-all hover:scale-[1.02] hover:shadow-2xl hover:shadow-indigo-600/40"
                >
                  <GraduationCap className="h-5 w-5" />
                  Enter Examination Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <a
                  href="#testify-os"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-7 py-4 text-sm font-bold text-slate-800 shadow-sm transition-all hover:border-indigo-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111e33] dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:bg-slate-800"
                >
                  <Terminal className="h-5 w-5 text-indigo-600 dark:text-cyan-400" />
                  Discover Testify OS
                </a>
              </div>

              {/* Security Pill Indicators */}
              <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>On-Device Edge Neural AI</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>PXE Network Boot & Live USB</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>Kernel Hardware Port Firewall</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>20s Multi-Shift Station Turnover</span>
                </div>
              </div>
            </div>

            {/* ── Interactive Ecosystem Preview Frame ── */}
            <div className="mt-16 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0c1626]">
              {/* Window Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-100/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-rose-500/80" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/80" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
                  <span className="ml-3 font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
                    testify-ecosystem-preview.live
                  </span>
                </div>

                {/* Tab Selectors */}
                <div className="flex rounded-xl bg-slate-200 p-1 dark:bg-slate-800">
                  <button
                    onClick={() => setActiveTab('kiosk')}
                    className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                      activeTab === 'kiosk'
                        ? 'bg-white text-indigo-700 shadow-sm dark:bg-[#111e33] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    CBT Exam Terminal
                  </button>
                  <button
                    onClick={() => setActiveTab('monitor')}
                    className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                      activeTab === 'monitor'
                        ? 'bg-white text-indigo-700 shadow-sm dark:bg-[#111e33] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Video className="h-3.5 w-3.5" />
                    Invigilator Monitor
                  </button>
                  <button
                    onClick={() => setActiveTab('builder')}
                    className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition-all ${
                      activeTab === 'builder'
                        ? 'bg-white text-indigo-700 shadow-sm dark:bg-[#111e33] dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Bot className="h-3.5 w-3.5" />
                    AI Paper Generator
                  </button>
                </div>
              </div>

              {/* Tab 1: CBT Exam Terminal */}
              {activeTab === 'kiosk' && (
                <div className="p-6 sm:p-10">
                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left Question Area */}
                    <div className="space-y-6 lg:col-span-8">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-indigo-100 px-3 py-1 font-mono text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                            Section: Advanced Algorithms
                          </span>
                          <span className="text-xs text-slate-500">Question 14 of 50</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            Hardware Lockdown Active
                          </span>
                          <span className="rounded-lg bg-slate-100 px-3 py-1 font-mono text-xs font-black text-slate-800 dark:bg-slate-800 dark:text-white">
                            ⏱ 01:42:18 Left
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-base font-bold sm:text-lg text-slate-900 dark:text-white">
                          What is the worst-case time complexity of lookup in a balanced Red-Black Tree with N nodes?
                        </h4>
                        <div className="space-y-2.5">
                          {['O(1)', 'O(log N)', 'O(N)', 'O(N log N)'].map((opt, idx) => (
                            <label
                              key={opt}
                              className={`flex items-center gap-3 rounded-2xl border p-4 text-xs font-semibold sm:text-sm transition-all ${
                                idx === 1
                                  ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 dark:border-indigo-500 dark:bg-indigo-950/30 dark:text-indigo-200'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:bg-slate-800/40'
                              }`}
                            >
                              <div
                                className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${
                                  idx === 1
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : 'border-slate-300 text-slate-500'
                                }`}
                              >
                                {String.fromCharCode(65 + idx)}
                              </div>
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <button className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                          Mark for Review
                        </button>
                        <div className="flex gap-2">
                          <button className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
                            Previous
                          </button>
                          <button className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white shadow hover:bg-indigo-700">
                            Save & Next
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right Question Palette & Live Camera Status */}
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-4">
                      {/* Proctoring Pill */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                            <Video className="h-4 w-4 text-emerald-500" />
                            Proctoring Stream
                          </span>
                          <span className="font-mono text-[11px] text-emerald-600 font-bold">LIVE • 2.5s Frame</span>
                        </div>
                        <div className="mt-2.5 h-24 rounded-lg bg-slate-900 flex flex-col items-center justify-center text-slate-400 text-xs">
                          <Cpu className="h-5 w-5 text-indigo-400 mb-1" />
                          <span>Candidate Verified</span>
                          <span className="text-[10px] text-slate-500">Face Center • Normal</span>
                        </div>
                      </div>

                      {/* Question Palette Grid */}
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                          Question Palette (50)
                        </p>
                        <div className="grid grid-cols-5 gap-1.5 text-xs font-mono font-bold">
                          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                            <div
                              key={n}
                              className={`flex h-8 items-center justify-center rounded-lg border ${
                                n === 14
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : n < 14
                                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                  : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {n}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Invigilator Command Center */}
              {activeTab === 'monitor' && (
                <div className="p-6 sm:p-10 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                        Live Exam Room: Computer Science Final Year (Batch A)
                      </h4>
                      <p className="text-xs text-slate-500">64 Active Terminals • 0 Offline • Real-time AI Sentry</p>
                    </div>
                    <div className="flex gap-2">
                      <span className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 62 Clean
                      </span>
                      <span className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 text-xs font-bold text-rose-500 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" /> 2 Flagged
                      </span>
                    </div>
                  </div>

                  {/* Candidate Monitor Grid */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {/* Student 1: Clean */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">Station 01: Aman Kumar</span>
                        <span className="text-[11px] font-mono text-emerald-500 font-bold">0 Strikes</span>
                      </div>
                      <div className="h-32 rounded-xl bg-slate-950 flex flex-col items-center justify-center text-slate-400 text-xs relative overflow-hidden">
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-emerald-500/80 text-[10px] text-white font-bold">
                          Normal Focus
                        </span>
                        <Video className="h-6 w-6 text-slate-600 mb-1" />
                        <span className="text-[11px]">Heartbeat: 2.1s ago</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                        <button className="rounded-lg bg-indigo-50 text-indigo-700 py-1 dark:bg-indigo-950 dark:text-indigo-300">
                          WebRTC Live
                        </button>
                        <button className="rounded-lg bg-slate-100 text-slate-700 py-1 dark:bg-slate-800 dark:text-slate-300">
                          Audit Log
                        </button>
                      </div>
                    </div>

                    {/* Student 2: Flagged Mobile Phone */}
                    <div className="rounded-2xl border-2 border-rose-500/60 bg-rose-50/20 p-4 space-y-3 dark:border-rose-500/40 dark:bg-rose-950/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">Station 08: Candidate #108</span>
                        <span className="text-[11px] font-mono text-rose-500 font-bold bg-rose-100 px-2 py-0.5 rounded-full dark:bg-rose-950">
                          1/2 Strikes
                        </span>
                      </div>
                      <div className="h-32 rounded-xl bg-slate-950 flex flex-col items-center justify-center text-rose-400 text-xs relative overflow-hidden border border-rose-500/40">
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-[10px] text-white font-bold flex items-center gap-1">
                          <Smartphone className="h-3 w-3" /> Phone Detected
                        </span>
                        <ShieldAlert className="h-7 w-7 text-rose-500 mb-1 animate-pulse" />
                        <span className="text-[11px] text-rose-300">Evidence Snapshot Logged</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[11px] font-bold">
                        <button className="rounded-lg bg-amber-500/10 text-amber-500 py-1 hover:bg-amber-500/20">
                          Warn
                        </button>
                        <button className="rounded-lg bg-rose-500/10 text-rose-500 py-1 hover:bg-rose-500/20">
                          Strike
                        </button>
                        <button className="rounded-lg bg-emerald-500/10 text-emerald-500 py-1 hover:bg-emerald-500/20 flex items-center justify-center">
                          <RotateCcw className="h-3 w-3" />
                        </button>
                        <button className="rounded-lg bg-red-600 text-white py-1 hover:bg-red-700">
                          Ban
                        </button>
                      </div>
                    </div>

                    {/* Student 3: Clean */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">Station 12: Priya Sharma</span>
                        <span className="text-[11px] font-mono text-emerald-500 font-bold">0 Strikes</span>
                      </div>
                      <div className="h-32 rounded-xl bg-slate-950 flex flex-col items-center justify-center text-slate-400 text-xs relative overflow-hidden">
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-emerald-500/80 text-[10px] text-white font-bold">
                          Normal Focus
                        </span>
                        <Video className="h-6 w-6 text-slate-600 mb-1" />
                        <span className="text-[11px]">Heartbeat: 1.8s ago</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                        <button className="rounded-lg bg-indigo-50 text-indigo-700 py-1 dark:bg-indigo-950 dark:text-indigo-300">
                          WebRTC Live
                        </button>
                        <button className="rounded-lg bg-slate-100 text-slate-700 py-1 dark:bg-slate-800 dark:text-slate-300">
                          Audit Log
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: AI Paper Generator */}
              {activeTab === 'builder' && (
                <div className="p-6 sm:p-10 space-y-6">
                  <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                      AI Question Paper Architect & Bloom Taxonomy Classifier
                    </h4>
                    <p className="text-xs text-slate-500">
                      Upload syllabus PDFs, specify difficulty ratios, and generate comprehensive question banks in seconds.
                    </p>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/50">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        <Bot className="h-4 w-4" />
                        <span>Prompt Specification</span>
                      </div>
                      <div className="rounded-xl bg-white p-3 text-xs font-mono text-slate-700 border border-slate-200 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-300">
                        Generate 30 MCQs on Distributed Consensus (Raft vs Paxos). 40% Conceptual, 40% Failure Scenario, 20% Math.
                      </div>
                      <div className="flex gap-2">
                        <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                          Single Choice
                        </span>
                        <span className="rounded-lg bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                          Multi-Select
                        </span>
                        <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          Coding Sandbox
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-50/20 p-5 dark:bg-emerald-950/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          Generated Question #01
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">Difficulty: Hard</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        In Raft, if a follower receives an AppendEntries RPC with a term strictly lower than its current term, what is the exact response?
                      </p>
                      <div className="text-[11px] space-y-1 text-slate-600 dark:text-slate-400">
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-medium">
                          ✓ Rejects immediately and replies with currentTerm.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ── CORE PILLARS & FEATURES ── */}
        <section id="features" className="px-6 py-28 border-t border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#070d18]">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-20 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                <ShieldCheck className="h-4 w-4" />
                Comprehensive Exam Security Architecture
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">
                Built to Prevent Every Known Vector of Academic Dishonesty
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-300">
                Engineered from the operating system kernel up to the cloud analytics pipeline.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {/* Feature 1 */}
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/50 p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="mb-6 inline-flex rounded-2xl bg-indigo-100 p-4 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <Terminal className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Bare-Metal Kiosk OS</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Bootable ISO & PXE network boot. Disables virtual machines, Alt+Tab, dual displays, and secondary OS partitions.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/50 p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="mb-6 inline-flex rounded-2xl bg-cyan-100/70 p-4 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
                  <Eye className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Edge AI Computer Vision</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Runs lightweight neural detectors directly in the client browser. Detects smartphones, multi-face presence, and candidate absence in real time.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/50 p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="mb-6 inline-flex rounded-2xl bg-emerald-100 p-4 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <RefreshCw className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">20s Shift Turnover</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Instantly wipes volatile RAM, session cookies, and cached data between consecutive student shifts. Ready for Batch 2 in 20 seconds flat.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50/50 p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="mb-6 inline-flex rounded-2xl bg-purple-100 p-4 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                  <WifiOff className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Offline Fault Tolerance</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Continuous local state persistence. If the lab switch or Wi-Fi drops, the candidate continues testing uninterrupted with instant sync on recovery.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── TESTIFY OS SHOWCASE SECTION ── */}
        <section id="testify-os" className="px-6 py-28 bg-slate-100/70 dark:bg-[#091120] border-t border-slate-200 dark:border-slate-800">
          <div className="mx-auto w-full max-w-7xl">
            <div className="grid items-center gap-16 lg:grid-cols-2">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                  <HardDrive className="h-4 w-4" />
                  Bare-Metal Operating System
                </div>

                <h2 className="text-3xl font-black sm:text-5xl tracking-tight text-slate-900 dark:text-white">
                  Testify OS: Turn Any Lab Into an Invulnerable Testing Center
                </h2>

                <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  Commercial exam software installed on general-purpose Windows or Mac computers remains vulnerable
                  to background keyloggers, screen streamers, and driver bypasses. Testify OS solves this by booting an
                  immutable, hardened Linux kernel from network or USB.
                </p>

                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">PXE Zero-Install Boot</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Boot 500+ lab workstations over a single local network cable in minutes without installing anything on local drives.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">Kernel-Level Hardware Port Lockdown</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Blocks all rogue USB storage drives, Bluetooth dongles, Wi-Fi adapters, and secondary video taps at the Linux kernel layer.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">OverlayFS In-Memory Ephemeral Storage</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Operating system runs entirely in volatile RAM. No test answers or cache persist on the machine after power-off.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side Visual OS Console Card */}
              <div className="rounded-3xl border border-slate-300 bg-slate-950 p-6 shadow-2xl font-mono text-xs dark:border-slate-800 text-slate-300">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-emerald-500" />
                    <span className="font-bold text-white text-[11px]">Testify OS Kernel 6.6-LTS [LOCKED]</span>
                  </div>
                  <span className="text-[10px] text-slate-500">v1.0 Production ISO</span>
                </div>

                <div className="space-y-2 text-[11px] leading-relaxed">
                  <p className="text-emerald-400">[ OK ] Started Testify Hardware Sentry Daemon.</p>
                  <p className="text-slate-400">[ INFO ] USB Storage subsystem disabled: unbind 0000:00:14.0</p>
                  <p className="text-slate-400">[ INFO ] External HDMI/DisplayPort hotplug polling disabled.</p>
                  <p className="text-emerald-400">[ OK ] Invigilator Master Port established on eth0 (10.0.0.105)</p>
                  <p className="text-indigo-400">[ KIOSK ] Launching Protected Candidate Session...</p>
                  <div className="p-3 my-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-slate-300 font-bold">
                      <span>Station Identity:</span>
                      <span className="text-white">LAB-04-NODE-28</span>
                    </div>
                    <div className="flex justify-between text-slate-300 font-bold">
                      <span>Auto Shift Reset:</span>
                      <span className="text-emerald-400">Armed (PIN: 8821)</span>
                    </div>
                    <div className="flex justify-between text-slate-300 font-bold">
                      <span>Proctoring Stream:</span>
                      <span className="text-emerald-400">Active (2.5s Frame Sync)</span>
                    </div>
                  </div>
                  <p className="text-slate-500 text-[10px]">// Station is locked in full-screen isolated workspace.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── AI PROCTORING & EVIDENCE VAULT ── */}
        <section id="proctoring" className="px-6 py-28 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d18]">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-20 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                <Video className="h-4 w-4" />
                Real-Time Remote Invigilation
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">
                Zero-Latency Monitoring with Indisputable Evidence Vault
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-300">
                Every violation is backed by high-resolution photographic snapshots and audit logs.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {/* Card 1 */}
              <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 space-y-4 dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <Smartphone className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Edge Mobile Phone Detection</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  On-device ML models scan video streams continuously for smartphones, secondary screens, or earpieces without hogging server bandwidth.
                </p>
              </div>

              {/* Card 2 */}
              <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 space-y-4 dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-100/70 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
                  <Video className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Zero-Delay WebRTC Feed</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Invigilators can instantly open peer-to-peer WebRTC video streams with any candidate for immediate live inspection without refreshing.
                </p>
              </div>

              {/* Card 3 */}
              <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-8 space-y-4 dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <RotateCcw className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Pardon & Revoke False Alarms</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Faculty maintain full control. If an AI detection was caused by lighting or a cough, the invigilator can review the photo and revoke the strike with 1 click.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3 STAKEHOLDER PORTALS ── */}
        <section id="portals" className="px-6 py-28 border-t border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#091120]">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-20 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                <Users2 className="h-4 w-4" />
                Unified Campus Architecture
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">
                Tailored Workspaces for Every Academic Role
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-300">
                Seamless collaboration between candidates, educators, and institutional administrators.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {/* Portal 1: Student */}
              <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Candidate Portal</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Clean, high-focus exam room with sectional switching, question palette, live countdown, and instant answer recovery.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Live Exam Countdown & Auto-Submit
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Admit Card Roll Verification
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Instant Result Scorecard & Analytics
                  </li>
                </ul>
                <Link
                  href="/student-login"
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-cyan-400"
                >
                  Student Login <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Portal 2: Teacher */}
              <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
                  <Bot className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Faculty & Invigilation</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  AI-assisted question generation, manual grade overrides, live student video grid, and disciplinary controls.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    AI Syllabus Question Generator
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Live Exam Monitor & Incident Evidence Vault
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    One-Click Strike Revocation & Pardon
                  </li>
                </ul>
                <Link
                  href="/teacher-login"
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-cyan-400"
                >
                  Faculty Login <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Portal 3: Admin */}
              <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1828]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Institution Administration</h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Centralized control over academic departments, course batches, exam schedules, and invigilator assignments.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300 pt-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Department & Batch Roster Sync
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Role-Based Access Control (RBAC)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    Comprehensive Examination Audit Trails
                  </li>
                </ul>
                <Link
                  href="/admin-login"
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-cyan-400"
                >
                  Admin Login <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── PRICING / LICENSING ── */}
        <section id="pricing" className="px-6 py-28 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d18]">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-20 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/40 dark:text-indigo-300">
                <BarChart3 className="h-4 w-4" />
                Transparent Institutional Licensing
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">Plans Designed for Every Scale</h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-300">
                From single academic departments to state-wide examination boards.
              </p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {plans.map((plan) => (
                <article
                  key={plan.name}
                  className={`relative overflow-hidden rounded-3xl p-8 transition-all duration-300 ${
                    plan.is_featured
                      ? 'scale-[1.02] border-2 border-indigo-600 bg-gradient-to-br from-white to-indigo-50 shadow-2xl shadow-indigo-600/15 dark:border-indigo-500 dark:from-[#0e1828] dark:to-indigo-950/30'
                      : 'border border-slate-200 bg-slate-50/50 hover:shadow-lg dark:border-slate-800 dark:bg-[#0e1828]'
                  }`}
                >
                  {plan.is_featured && (
                    <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-md">
                      <Sparkles className="h-3.5 w-3.5" />
                      Most Popular for Colleges
                    </div>
                  )}

                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white capitalize">{plan.name}</h3>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-black text-slate-900 dark:text-white sm:text-5xl">
                      {plan.price_inr > 0
                        ? `₹${plan.price_inr.toLocaleString()}`
                        : plan.name.toLowerCase().includes('enterprise')
                        ? 'Custom'
                        : 'Free'}
                    </span>
                    <span className="text-xs font-bold text-slate-500">{plan.period}</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{plan.description}</p>

                  <ul className="mt-8 space-y-3">
                    {(plan.features || []).map((feature) => (
                      <li key={feature} className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => handlePlanAction(plan)}
                    className={`mt-10 w-full rounded-xl py-3.5 text-xs font-extrabold uppercase tracking-wider transition-all ${
                      plan.is_featured
                        ? 'bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md hover:shadow-lg'
                        : 'border border-slate-300 bg-white text-slate-900 hover:border-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:border-indigo-500'
                    }`}
                  >
                    {plan.cta_text || 'Select Plan'}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── CALL TO ACTION BANNER ── */}
        <section className="px-6 py-28 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d18]">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 p-12 text-center text-white shadow-2xl md:p-16">
            <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
            <div className="relative z-10 space-y-6">
              <h2 className="text-3xl font-black sm:text-5xl tracking-tight">
                Ready to Upgrade Your Institution's Examination Security?
              </h2>
              <p className="mx-auto max-w-2xl text-base text-indigo-100">
                Join forward-thinking universities delivering tamper-proof, scalable online assessments today.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <Link
                  href="/login-selection"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 text-sm font-extrabold text-indigo-900 shadow-xl transition-all hover:bg-slate-100"
                >
                  Access Exam Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login-selection"
                  className="inline-flex items-center gap-2 rounded-2xl border border-indigo-300/40 bg-indigo-950/40 px-8 py-4 text-sm font-bold text-white transition-all hover:bg-indigo-950/70"
                >
                  Faculty & Admin Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── FOOTER ── */}
      <footer className="border-t border-slate-200 bg-white px-6 py-14 dark:border-slate-800 dark:bg-[#050a12]">
        <div className="mx-auto grid w-full max-w-7xl gap-10 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5 text-2xl font-black text-slate-900 dark:text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <span>Testify</span>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Enterprise digital examination & proctoring ecosystem. Delivering uncompromised academic integrity for modern institutions.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900 dark:text-white">Architecture</h4>
            <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <a href="#testify-os" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Testify OS Kiosk</a>
              <a href="#proctoring" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Edge AI Proctoring</a>
              <a href="#features" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Hardware Port Lockdown</a>
              <a href="#features" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">20s Shift Reset</a>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900 dark:text-white">Portals</h4>
            <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <Link href="/student-login" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Candidate Testing</Link>
              <Link href="/teacher-login" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Faculty & Proctoring</Link>
              <Link href="/admin-login" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Institution Admin</Link>
              <Link href="/login-selection" className="block transition hover:text-indigo-600 dark:hover:text-cyan-400">Unified Login Hub</Link>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900 dark:text-white">Security & Integrity</h4>
            <div className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
              <p className="text-emerald-500 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Kernel Hardware Isolation
              </p>
              <p className="text-emerald-500 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Air-Gapped PXE Network Boot
              </p>
              <p className="text-emerald-500 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Cryptographic Evidence Vault
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex w-full max-w-7xl flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 text-xs text-slate-500 dark:border-slate-800 md:flex-row">
          <p>© 2026 Testify Ecosystem. All rights reserved.</p>
          <div className="inline-flex items-center gap-2 font-semibold text-indigo-600 dark:text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            Zero-Compromise Examination Integrity
          </div>
        </div>
      </footer>
    </div>
  )
}
