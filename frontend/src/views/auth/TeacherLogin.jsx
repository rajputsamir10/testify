"use client"

import { useState } from 'react'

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
  BookOpen,
  GraduationCap,
  Headset,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { authAPI } from '../../api/authAPI'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import { setAuthTokens } from '../../utils/authStorage'

const schema = z.object({
  teacher_id: z.string().min(1, 'Teacher ID is required'),
  password: z.string().min(1, 'Password is required'),
})

function TeacherLogin() {
  const router = useRouter()
  const { login } = useAuth()
  const [requires2FA, setRequires2FA] = useState(false)
  const [alreadyLoggedIn, setAlreadyLoggedIn] = useState(false)
  const [tempUserData, setTempUserData] = useState(null)
  const [twoFactorToken, setTwoFactorToken] = useState('')
  const [verifying2FA, setVerifying2FA] = useState(false)

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { teacher_id: '', password: '' },
  })

  const onSubmit = async (values, force = false) => {
    // Ensure force is a boolean (prevents event object from being passed as force)
    const isForce = force === true;
    try {
      const { data } = await authAPI.teacherLogin({ ...values, force: isForce })
      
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
      router.push('/teacher')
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
        token: twoFactorToken,
        pre_auth_token: tempUserData.pre_auth_token,
      })
      
      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Login verified')
      router.push('/teacher')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid 2FA code'))
    } finally {
      setVerifying2FA(false)
    }
  }

  return (
    <div className="auth-page min-h-screen bg-slate-50 font-body text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#f8fafc]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <section className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-[#070d18] p-8 text-white lg:flex lg:w-1/2 lg:p-16">
          <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-purple-600/25 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-indigo-900/30 blur-3xl" />

          <div className="relative z-10 w-full max-w-xl">
            <div className="mb-16 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg text-purple-600">
                <GraduationCap className="h-7 w-7" />
              </div>
              <span className="font-headline text-3xl font-extrabold tracking-tight">Testify</span>
            </div>

            <div className="space-y-6">
              <h2 className="font-headline text-4xl font-extrabold leading-tight lg:text-6xl">
                Faculty &amp;
                <br />
                <span className="text-purple-300">Educator Portal</span>
              </h2>
              <p className="max-w-md text-lg font-medium text-slate-300 opacity-90 lg:text-xl">
                Empower learning through secure assessments, real-time evaluation, and AI-assisted insights.
              </p>
            </div>

            <div className="mt-16 grid gap-6">
              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-purple-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Exam Management</h4>
                  <p className="text-sm text-slate-400">Create, schedule and manage tests effortlessly</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-purple-600">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Automated Evaluation</h4>
                  <p className="text-sm text-slate-400">Fast-track grading with automated analysis</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-purple-600">
                  <Headset className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Live Proctor Oversight</h4>
                  <p className="text-sm text-slate-400">Real-time candidate monitoring and logs</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="auth-panel flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 sm:p-8 dark:bg-[#070d18] lg:w-1/2 lg:p-16">
          <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-600 text-white shadow-sm">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-headline text-lg font-black tracking-tight text-slate-900 dark:text-white">Testify</span>
            </div>
          </div>

          <div className="auth-frame-card w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="mb-8 text-left">
              <h2 className="font-headline mb-2 text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
                {requires2FA ? 'Two-Factor Auth' : 'Teacher Portal'}
              </h2>
              <p className="font-medium text-[#475569] dark:text-slate-300">
                {requires2FA ? 'Enter the code from your authenticator app.' : 'Please enter your credentials to continue'}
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
                  disabled={verifying2FA || twoFactorToken.length < 6}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3.5 font-bold text-white shadow-lg shadow-purple-600/25 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
                >
                  {verifying2FA ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify & Login
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setRequires2FA(false)}
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-300"
                >
                  Back to Login
                </button>
              </form>
            ) : (
              <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300" htmlFor="teacher-id">
                    Teacher ID
                  </label>
                  <div className="group relative">
                    <Badge className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" />
                    <input
                      id="teacher-id"
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15 dark:bg-[#1a2945] dark:border-slate-600 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#8ACBD0] dark:focus:ring-[#8ACBD0]/20"
                      placeholder="Enter your unique ID"
                      {...form.register('teacher_id')}
                    />
                  </div>
                  {form.formState.errors.teacher_id && (
                    <span className="block px-1 text-xs text-rose-600">{form.formState.errors.teacher_id.message}</span>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300" htmlFor="password">
                    Password
                  </label>
                  <div className="group relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" />
                    <input
                      id="password"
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
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3.5 font-bold text-white shadow-lg shadow-purple-600/25 transition-all hover:scale-[1.01] active:scale-[0.98]"
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>
                        Login to Faculty Portal
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                )}
              </form>
            )}

            <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <Link href="/forgot-password" className="text-xs font-bold text-purple-600 dark:text-purple-400 transition-colors hover:underline">
                Forgot Password?
              </Link>

              <button type="button" className="text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-white">
                Need Help?
              </button>
            </div>
          </div>

          <div className="auth-support-card mt-6 flex w-full max-w-md items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Secure Access</h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Your faculty session is protected with enterprise-grade encryption.</p>
            </div>
          </div>

          <div className="mt-auto w-full max-w-md pt-12 pb-4">
            <div className="flex items-center justify-center gap-4 text-[11px] font-bold uppercase tracking-widest text-[#475569] dark:text-slate-400">
              <div className="flex gap-4">
                <button type="button" className="transition-colors hover:text-[#170C79] dark:hover:text-white">Privacy</button>
                <button type="button" className="transition-colors hover:text-[#170C79] dark:hover:text-white">Terms</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default TeacherLogin
