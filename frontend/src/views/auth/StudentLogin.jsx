"use client"

import { useEffect, useState } from 'react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'react-toastify'
import {
  ArrowLeft,
  ArrowRight,
  Badge,
  Bolt,
  GraduationCap,
  Headset,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react'
import { authAPI } from '../../api/authAPI'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import { setAuthTokens } from '../../utils/authStorage'

const schema = z.object({
  roll_number: z.string().min(1, 'Please enter your roll number'),
  password: z.string().min(1, 'Please enter your password'),
})

function StudentLogin({ initialKiosk = false }) {
  const router = useRouter()
  const { login } = useAuth()
  const [requires2FA, setRequires2FA] = useState(false)
  const [alreadyLoggedIn, setAlreadyLoggedIn] = useState(false)
  const [tempUserData, setTempUserData] = useState(null)
  const [twoFactorToken, setTwoFactorToken] = useState('')
  const [verifying2FA, setVerifying2FA] = useState(false)
  const [isKiosk, setIsKiosk] = useState(() => {
    if (initialKiosk) return true
    if (typeof window === 'undefined') return false
    return Boolean(
      sessionStorage.getItem('testify_kiosk_mode') === '1' ||
      window.location.search.includes('kiosk=1') ||
      window.location.search.includes('mode=kiosk') ||
      navigator.userAgent.includes('TestifyOS')
    )
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const isKioskMode =
      sessionStorage.getItem('testify_kiosk_mode') === '1' ||
      window.location.search.includes('kiosk=1') ||
      window.location.search.includes('mode=kiosk') ||
      navigator.userAgent.includes('TestifyOS')

    if (isKioskMode) {
      sessionStorage.setItem('testify_kiosk_mode', '1')
      if (!isKiosk) {
        setIsKiosk(true)
      }
    }
  }, [isKiosk])

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { roll_number: '', password: '' },
  })

  const onSubmit = async (values, force = false) => {
    // Ensure force is a boolean (prevents event object from being passed as force)
    const isForce = force === true;
    try {
      const { data } = await authAPI.studentLogin({ ...values, force: isForce })
      
      if (data.already_logged_in) {
        setAlreadyLoggedIn(true)
        toast.warn('This account is already logged in on another device.')
        return
      }

      if (data.requires_2fa) {
        setRequires2FA(true)
        setTempUserData(data)
        toast.info('Two-Factor Authentication required')
        return
      }

      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Login successful')
      router.push('/student/exams')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Login failed'))
    }
  }

  const onVerify2FA = async (e) => {
    e.preventDefault()
    if (!twoFactorToken || twoFactorToken.length < 6) {
      toast.error('Please enter a valid 6-digit 2FA code')
      return
    }

    try {
      setVerifying2FA(true)
      const { data } = await authAPI.verify2FALogin({
        user_id: tempUserData.user_id,
        token: twoFactorToken
      })
      
      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Login verified')
      router.push('/student/exams')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid 2FA code'))
    } finally {
      setVerifying2FA(false)
    }
  }

  return (
    <div className="auth-page min-h-screen bg-[#8ACBD0] font-body text-[#0F172A] transition-colors duration-200">
      <div className={`flex min-h-screen flex-col ${isKiosk ? 'items-center justify-center p-4' : 'lg:flex-row'}`}>
        {/* Left marketing panel: ONLY rendered on standard web */}
        {!isKiosk && (
          <section className="hide-in-kiosk relative hidden items-center justify-center overflow-hidden bg-[#170C79] p-8 text-white lg:flex lg:w-1/2 lg:p-16">
            <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-indigo-600/50 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-indigo-900/50 blur-3xl" />

            <div className="relative z-10 w-full max-w-xl">
              <div className="mb-16 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-lg">
                  <GraduationCap className="h-7 w-7 text-[#170C79]" />
                </div>
                <span className="font-headline text-3xl font-extrabold tracking-tight">Testify</span>
              </div>

              <div className="space-y-6">
                <h2 className="font-headline text-4xl font-extrabold leading-tight lg:text-6xl">
                  Welcome back,
                  <br />
                  <span className="text-indigo-200">Student</span>
                </h2>
                <p className="max-w-md text-lg font-medium text-indigo-100 opacity-90 lg:text-xl">
                  Your portal to academic excellence. Access your assessments and track your progress in real-time.
                </p>
              </div>

              <div className="mt-16 grid gap-6">
                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Secure Testing</h4>
                    <p className="text-sm text-indigo-200">Proctored and encrypted environment</p>
                  </div>
                </div>

                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                    <Bolt className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Instant Results</h4>
                    <p className="text-sm text-indigo-200">Immediate feedback after submission</p>
                  </div>
                </div>

                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                    <Headset className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">24/7 Support</h4>
                    <p className="text-sm text-indigo-200">Dedicated help desk for technical assistance</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <main className={`auth-panel flex flex-col items-center justify-center bg-[#8ACBD0] p-4 sm:p-8 ${isKiosk ? 'kiosk-center-panel w-full max-w-lg min-h-0 py-8' : 'min-h-screen lg:w-1/2 lg:p-16'}`}>
          {!isKiosk && (
            <div className="hide-in-kiosk mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-bold text-[#170C79] shadow-sm backdrop-blur-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/90 dark:text-[#8ACBD0]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Link>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#170C79] text-white shadow-sm">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="font-headline text-lg font-black tracking-tight text-[#170C79] dark:text-[#8ACBD0]">Testify</span>
              </div>
            </div>
          )}

          {isKiosk && (
            <div className="show-in-kiosk mb-6 flex flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#170C79] text-white shadow-xl shadow-[#170C79]/30">
                <GraduationCap className="h-9 w-9" />
              </div>
              <h2 className="font-headline mt-3 text-2xl font-black tracking-tight text-[#170C79]">Testify Examination Portal</h2>
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#170C79]/10 px-3 py-1 text-xs font-bold text-[#170C79]">
                <ShieldCheck className="h-3.5 w-3.5" /> Secure Kiosk Environment
              </span>
            </div>
          )}

          <div className="auth-frame-card w-full max-w-md rounded-2xl border border-slate-200/80 bg-white/95 p-6 shadow-xl sm:p-8 backdrop-blur-md dark:border-slate-700/60 dark:bg-[#111e33]/95">
            <div className="mb-8">
              <h1 className="font-headline mb-2 text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                {requires2FA ? 'Two-Factor Auth' : isKiosk ? 'Student Sign In' : 'Student Login'}
              </h1>
              <p className="font-medium text-[#475569] dark:text-slate-300">
                {requires2FA ? 'Enter the code from your authenticator app.' : 'Please enter your credentials to begin examination.'}
              </p>
            </div>

            {requires2FA ? (
              <form className="space-y-6" onSubmit={onVerify2FA}>
                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300">
                    Verification Code
                  </label>
                  <div className="group relative">
                    <ShieldCheck className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" />
                    <input
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-center text-lg font-bold tracking-[0.2em] text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15 dark:bg-[#1a2945] dark:border-slate-600 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#8ACBD0] dark:focus:ring-[#8ACBD0]/20"
                      placeholder="000000"
                      maxLength={6}
                      value={twoFactorToken}
                      onChange={(e) => setTwoFactorToken(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifying2FA}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#170C79] py-4 font-bold text-white shadow-lg shadow-[#170C79]/20 transition-all hover:bg-[#11085c] hover:shadow-[#170C79]/40 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  {verifying2FA ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify and Continue
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form className="space-y-6" onSubmit={form.handleSubmit((values) => onSubmit(values, false))}>
                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300">
                    Roll Number
                  </label>
                  <div className="group relative">
                    <GraduationCap className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" />
                    <input
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15 dark:bg-[#1a2945] dark:border-slate-600 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#8ACBD0] dark:focus:ring-[#8ACBD0]/20"
                      placeholder="e.g. 2024CS101"
                      {...form.register('roll_number')}
                    />
                  </div>
                  {form.formState.errors.roll_number && (
                    <span className="block px-1 text-xs text-rose-600">{form.formState.errors.roll_number.message}</span>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300">
                    Password
                  </label>
                  <div className="group relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" />
                    <input
                      type="password"
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15 dark:bg-[#1a2945] dark:border-slate-600 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#8ACBD0] dark:focus:ring-[#8ACBD0]/20"
                      placeholder="••••••••"
                      {...form.register('password')}
                    />
                  </div>
                  {form.formState.errors.password && (
                    <span className="block px-1 text-xs text-rose-600">{form.formState.errors.password.message}</span>
                  )}
                </div>

                {alreadyLoggedIn && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-800 dark:bg-rose-950/40">
                    <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
                      You are currently logged in on another device. Would you like to logout from there and login here?
                    </p>
                    <button
                      type="button"
                      onClick={() => onSubmit(form.getValues(), true)}
                      className="mt-3 w-full rounded-lg bg-rose-600 py-2 text-sm font-bold text-white hover:bg-rose-700"
                    >
                      Logout from other device & Login
                    </button>
                    <button
                      type="button"
                      onClick={() => setAlreadyLoggedIn(false)}
                      className="mt-2 w-full text-xs font-bold text-rose-600 dark:text-rose-400 underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!alreadyLoggedIn && (
                  <button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#170C79] py-4 font-bold text-[#f4f1ff] shadow-lg shadow-[#170C79]/20 transition-all hover:bg-[#11085c] hover:shadow-[#170C79]/40 active:scale-[0.98] dark:bg-indigo-600 dark:hover:bg-indigo-500"
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>
                        Login to Exam
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                )}
              </form>
            )}

            {!isKiosk && (
              <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
                <Link href="/forgot-password" className="text-sm font-semibold text-[#170C79] dark:text-[#8ACBD0] transition-colors hover:underline">
                  Forgot Password?
                </Link>

                <button type="button" className="text-sm font-semibold text-[#475569] dark:text-slate-300 transition-colors hover:text-[#0F172A] dark:hover:text-white">
                  Need Help?
                </button>
              </div>
            )}
          </div>

          <div className="auth-support-card mt-6 flex w-full max-w-md items-center gap-4 rounded-xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-slate-700/60 dark:bg-[#111e33]/80">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#170C79]/10 text-[#170C79] dark:bg-indigo-500/15 dark:text-[#8ACBD0]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-white">Secure Connection</h3>
              <p className="mt-0.5 text-[11px] text-[#475569] dark:text-slate-300">Your assessment session is encrypted and monitored.</p>
            </div>
          </div>

          {!isKiosk && (
            <div className="mt-auto w-full max-w-md pt-12 pb-4">
              <div className="flex items-center justify-center gap-4 text-[11px] font-bold uppercase tracking-widest text-[#475569] dark:text-slate-400">
                <div className="flex gap-4">
                  <button type="button" className="transition-colors hover:text-[#170C79] dark:hover:text-white">Privacy</button>
                  <button type="button" className="transition-colors hover:text-[#170C79] dark:hover:text-white">Terms</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default StudentLogin
