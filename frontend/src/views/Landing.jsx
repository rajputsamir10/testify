"use client"

import { useEffect, useState } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '../context/AuthContext'
import {
  ArrowRight,
  BarChart3,
  Bot,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  ChevronRight,
  Gavel,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Users2,
  Zap,
} from 'lucide-react'
import { godAPI } from '../api/godAPI'
import ThemeToggleButton from '../components/ThemeToggleButton'

const featureCards = [
  {
    title: 'RBAC Access Control',
    description: 'Granular roles for admins, creators, proctors, and students.',
    icon: ShieldCheck,
    color: 'indigo',
  },
  {
    title: 'Smart AI Builder',
    description: 'AI-powered question generation with structured workflows.',
    icon: Bot,
    color: 'purple',
  },
  {
    title: 'Auto Evaluation',
    description: 'Instant grading with manual override capabilities.',
    icon: Sparkles,
    color: 'blue',
  },
  {
    title: 'Anti-Cheat System',
    description: 'Browser-lock and proctoring for exam integrity.',
    icon: Gavel,
    color: 'emerald',
  },
]

const defaultPlans = [
  {
    name: 'free',
    price_inr: 0,
    period: 'Forever',
    description: 'Perfect for individual educators.',
    features: ['5 Teachers', '100 Students', '10 Exams', 'Basic Questions'],
    cta_text: 'Start Free',
    is_featured: false,
  },
  {
    name: 'pro',
    price_inr: 12000,
    period: '/month',
    description: 'For mid-sized testing centers.',
    features: ['50 Teachers', '1,000 Students', 'Unlimited Exams', 'AI Practice', 'Analytics'],
    cta_text: 'Upgrade Now',
    is_featured: true,
  },
  {
    name: 'enterprise',
    price_inr: 0,
    period: 'Custom Pricing',
    description: 'For large universities.',
    features: ['Unlimited Users', 'Unlimited Exams', 'White-labeling', 'Dedicated Support'],
    cta_text: 'Contact Sales',
    is_featured: false,
  },
]

function Landing() {
  const router = useRouter()
  const { isAuthenticated, user } = useAuth()
  const [plans, setPlans] = useState(defaultPlans)

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data } = await godAPI.getPublicPlans()
        if (data && data.length > 0) {
          setPlans(data)
        }
      } catch (error) {
        console.error('Failed to fetch plans:', error)
      }
    }
    fetchPlans()
  }, [])

  const handlePremiumClick = (plan) => {
    // If user is not authenticated, redirect to login
    if (!isAuthenticated) {
      router.push('/login-selection')
      return
    }

    // If user is authenticated but not admin, show error
    if (user?.role !== 'admin') {
      router.push(`/${user?.role || 'admin'}-login`)
      return
    }

    // If admin, redirect to upgrade page (we'll create this)
    router.push('/admin/upgrade-plan')
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#070d18] dark:text-[#e8efff] transition-colors duration-200">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b1322]/95">
        <nav className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#170C79] to-[#56B6C6] text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <span>Testify</span>
          </div>
          <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="transition hover:text-[#170C79] dark:hover:text-[#8ACBD0]">Features</a>
            <a href="#pricing" className="transition hover:text-[#170C79] dark:hover:text-[#8ACBD0]">Pricing</a>
            <a href="#how-it-works" className="transition hover:text-[#170C79] dark:hover:text-[#8ACBD0]">How it works</a>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggleButton compact />
          <Link
            href="/login-selection"
            className="rounded-xl bg-gradient-to-r from-[#170C79] to-[#56B6C6] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#170C79]/20 transition hover:shadow-lg hover:shadow-[#170C79]/30"
          >
            Login
          </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden px-6 py-28">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#170C79]/5 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-[#56B6C6]/5 blur-3xl" />

          <div className="mx-auto grid w-full max-w-7xl items-center gap-16 lg:grid-cols-2">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#170C79] dark:border-slate-800 dark:bg-slate-900 dark:text-[#8ACBD0]">
                <Sparkles className="h-3 w-3" />
                Redefining Digital Assessments
              </div>
              
              <h1 className="mt-8 text-5xl font-black leading-tight md:text-6xl lg:text-7xl">
                Secure Exams, <span className="bg-gradient-to-r from-[#170C79] to-[#56B6C6] bg-clip-text text-transparent">Made Simple</span>
              </h1>
              
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                The ultimate platform for organizations to deliver secure, scalable, and intelligent online examinations with real-time proctoring and AI-powered evaluation.
              </p>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link
                  href="/login-selection"
                  className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#170C79] to-[#56B6C6] px-8 py-4 text-base font-bold text-white shadow-lg shadow-[#170C79]/25 transition hover:shadow-xl hover:shadow-[#170C79]/40"
                >
                  Get Started <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
                </Link>
                <Link
                  href="/login-selection"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-8 py-4 text-base font-bold text-slate-900 transition hover:border-[#170C79] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
                >
                  <GraduationCap className="h-5 w-5" />
                  Sign In
                </Link>
              </div>
            </div>

            <div className="relative z-10">
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xl transition-all duration-500 hover:-translate-y-2 dark:border-slate-800 dark:bg-[#111e33]">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#170C79]/5 transition-transform duration-700 group-hover:scale-150" />
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Exam Dashboard</p>
                    <div className="flex gap-1.5">
                      <div className="h-2 w-2 rounded-full bg-slate-300" />
                      <div className="h-2 w-2 rounded-full bg-slate-300" />
                      <div className="h-2 w-2 rounded-full bg-slate-300" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-[#170C79]">
                        <BookOpenCheck className="h-4 w-4" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Active Exams</p>
                        <p className="text-lg font-black text-slate-900 dark:text-white">24</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">+15%</span>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-600">Candidates</p>
                        <p className="mt-1 text-2xl font-black text-slate-900">1,248</p>
                      </div>
                      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-600">Success Rate</p>
                        <p className="mt-1 text-2xl font-black text-[#170C79]">87%</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="px-6 py-28">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-16 text-center">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#170C79]">
                <ShieldCheck className="h-3 w-3" />
                Key Features
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">Built for Enterprise Scale</h2>
              <p className="mt-4 max-w-2xl text-lg text-slate-600">Everything you need to deliver secure, intelligent assessments.</p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {featureCards.map((card) => {
                const colorMap = {
                  indigo: { bg: 'bg-indigo-50', icon: 'text-[#170C79]', orb: 'bg-indigo-500/5' },
                  purple: { bg: 'bg-purple-50', icon: 'text-[#56B6C6]', orb: 'bg-purple-500/5' },
                  blue: { bg: 'bg-blue-50', icon: 'text-blue-600', orb: 'bg-blue-500/5' },
                  emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600', orb: 'bg-emerald-500/5' },
                }
                const colors = colorMap[card.color]

                return (
                  <article key={card.title} className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#111e33]">
                    <div className={`absolute -right-12 -top-12 h-32 w-32 rounded-full ${colors.orb} transition-transform duration-700 group-hover:scale-150`} />
                    <div className={`relative z-10 mb-5 inline-flex rounded-2xl ${colors.bg} p-3 ${colors.icon}`}>
                      <card.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">{card.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{card.description}</p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="px-6 py-28">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-16 text-center">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#170C79]">
                <Zap className="h-3 w-3" />
                Quick Start
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">How Testify Works</h2>
              <p className="mt-4 max-w-2xl text-lg text-slate-600">Get started with just a few simple steps.</p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#111e33]">
                <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-indigo-500/5 transition-transform duration-700 group-hover:scale-150" />
                <div className="relative z-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#170C79]">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">1. Create Organization</h3>
                  <p className="mt-3 text-slate-600">Set up your institution and invite admins to manage the platform.</p>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#111e33]">
                <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-purple-500/5 transition-transform duration-700 group-hover:scale-150" />
                <div className="relative z-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-[#56B6C6]">
                    <Layers className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">2. Build Exams</h3>
                  <p className="mt-3 text-slate-600">Create exams with AI assistance or use pre-built question banks.</p>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 transition-all duration-500 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#111e33]">
                <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-emerald-500/5 transition-transform duration-700 group-hover:scale-150" />
                <div className="relative z-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">3. Deliver & Evaluate</h3>
                  <p className="mt-3 text-slate-600">Administer exams with proctoring and get instant AI-powered results.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="px-6 py-28">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-16 text-center">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#170C79]">
                <BarChart3 className="h-3 w-3" />
                Transparent Pricing
              </div>
              <h2 className="mt-6 text-4xl font-black md:text-5xl">Plans for Every Scale</h2>
              <p className="mt-4 max-w-2xl text-lg text-slate-600">Choose the perfect plan for your institution.</p>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {plans.map((plan) => (
                <article
                  key={plan.name}
                  className={`relative overflow-hidden rounded-3xl p-8 transition-all duration-500 ${
                    plan.is_featured
                      ? 'scale-[1.02] border border-[#170C79] bg-gradient-to-br from-white to-indigo-50 shadow-2xl shadow-[#170C79]/15 dark:from-[#111e33] dark:to-[#170C79]/30 dark:border-indigo-500'
                      : 'border border-slate-200 bg-white hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-[#111e33]'
                  }`}
                >
                  {plan.is_featured && (
                    <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#170C79]/5" />
                  )}
                  <div className="relative z-10">
                    {plan.is_featured && (
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#170C79] bg-indigo-50 px-3 py-1 text-xs font-bold text-[#170C79]">
                        <Sparkles className="h-3 w-3" />
                        Most Popular
                      </span>
                    )}
                    
                    <h3 className="mt-4 text-2xl font-bold capitalize text-slate-900 dark:text-white">{plan.name}</h3>
                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-5xl font-black text-slate-900 dark:text-white">
                        {plan.price_inr > 0 ? `₹${plan.price_inr.toLocaleString()}` : (plan.name === 'enterprise' ? 'Custom' : 'Free')}
                      </span>
                      <span className="text-sm font-semibold text-slate-600">{plan.period}</span>
                    </div>
                    <p className="mt-3 text-slate-600">{plan.description}</p>

                    <ul className="mt-8 space-y-3">
                      {(plan.features || []).map((feature) => (
                        <li key={feature} className="flex items-center gap-3 text-sm text-slate-700">
                          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#170C79]" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => handlePremiumClick(plan.name)}
                      className={`mt-10 w-full rounded-xl py-3.5 text-sm font-bold transition ${
                        plan.is_featured
                          ? 'bg-gradient-to-r from-[#170C79] to-[#56B6C6] text-white hover:shadow-lg hover:shadow-[#170C79]/30'
                          : 'border border-slate-300 bg-white text-slate-900 hover:border-[#170C79] hover:bg-indigo-50'
                      }`}
                    >
                      {plan.cta_text}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 py-28">
          <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-indigo-50 p-12 text-center shadow-xl md:p-16 dark:border-slate-800 dark:from-[#111e33] dark:to-[#170C79]/20">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#170C79]/5 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#56B6C6]/5 blur-3xl" />
            <div className="relative z-10">
              <h2 className="text-4xl font-black md:text-5xl">Ready to Transform Your Exams?</h2>
              <p className="relative mx-auto mt-6 max-w-2xl text-lg text-slate-600">
                Join institutions delivering secure, scalable online assessments with Testify.
              </p>

              <div className="relative mt-10 flex flex-col justify-center gap-4 sm:flex-row">
                <Link
                  href="/login-selection"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#170C79] to-[#56B6C6] px-8 py-4 text-lg font-bold text-white shadow-lg shadow-[#170C79]/25 transition hover:shadow-xl hover:shadow-[#170C79]/40"
                >
                  Get Started <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/login-selection"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-8 py-4 text-lg font-bold text-slate-900 transition hover:border-[#170C79] hover:bg-indigo-50"
                >
                  <Users2 className="h-5 w-5" />
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-14 dark:border-slate-800 dark:bg-[#070d18]">
        <div className="mx-auto grid w-full max-w-7xl gap-10 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#170C79] to-[#56B6C6] text-white">
                <BarChart3 className="h-4 w-4" />
              </div>
              Testify
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Digital examinations platform designed for institutions delivering secure and scalable assessments.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900">Product</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <a href="#features" className="transition hover:text-[#170C79]">Features</a>
              <a href="#pricing" className="transition hover:text-[#170C79]">Pricing</a>
              <a href="#how-it-works" className="transition hover:text-[#170C79]">How it works</a>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900">Legal</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <a href="#" className="transition hover:text-[#170C79]">Privacy Policy</a>
              <a href="#" className="transition hover:text-[#170C79]">Terms of Service</a>
              <a href="#" className="transition hover:text-[#170C79]">Contact</a>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-900">Resources</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <a href="#" className="transition hover:text-[#170C79]">Documentation</a>
              <a href="#" className="transition hover:text-[#170C79]">Support</a>
              <a href="#" className="transition hover:text-[#170C79]">Status</a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex w-full max-w-7xl flex-col items-center justify-between gap-3 border-t border-slate-200 pt-8 text-xs text-slate-600 md:flex-row">
          <p>© 2026 Sharkgrid. All rights reserved.</p>
          <div className="inline-flex items-center gap-2 font-semibold text-[#170C79]">
            <CheckCircle2 className="h-4 w-4" />
            Secure & Scalable Assessments
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Landing
