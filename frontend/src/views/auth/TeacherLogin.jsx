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
  Award,
  Badge,
  GraduationCap,
  Headset,
  Loader2,
  LineChart,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { authAPI } from '../../api/authAPI'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'

const schema = z.object({
  teacher_id: z.string().min(1),
  password: z.string().min(1),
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

      login(data.user || data.access, data.refresh)
      toast.success('Teacher login successful')
      router.push('/teacher')
    } catch (error) {
      console.error('Login error:', error)
      toast.error(getErrorMessage(error, 'Teacher login failed'))
    }
  }

  const onVerify2FA = async (e) => {
    e.preventDefault()
    if (twoFactorToken.length < 6) return
    
    setVerifying2FA(true)
    try {
      const { data } = await authAPI.loginVerify2FA({
        user_id: tempUserData.user_id,
        token: twoFactorToken
      })
      
      login(data.user || data.access, data.refresh)
      toast.success('Login verified')
      router.push('/teacher')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid 2FA code'))
    } finally {
      setVerifying2FA(false)
    }
  }

  return (
    <div className="auth-page min-h-screen bg-[#8ACBD0] font-body text-[#0F172A]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <section className="relative hidden items-center justify-center overflow-hidden bg-[#170C79] p-8 text-white lg:flex lg:w-1/2 lg:p-16">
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
                <span className="text-indigo-200">Educator</span>
              </h2>
              <p className="max-w-md text-lg font-medium text-indigo-100 opacity-90 lg:text-xl">
                Access your teaching dashboard to streamline your classroom management and focus on what matters most: student growth.
              </p>
            </div>

            <div className="mt-16 grid gap-6">
              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Grade Assessments</h4>
                  <p className="text-sm text-indigo-200">Quick and intuitive evaluation tools</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Manage Classes</h4>
                  <p className="text-sm text-indigo-200">Organize students and schedules</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 transition-all group-hover:bg-white group-hover:text-[#170C79]">
                  <LineChart className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Track Progress</h4>
                  <p className="text-sm text-indigo-200">Real-time insights and analytics</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="auth-panel flex min-h-screen flex-col items-center justify-center bg-[#8ACBD0] p-6 sm:p-8 lg:w-1/2 lg:p-16">
          <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
            <Link href="/login-selection" className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-bold text-[#170C79] shadow-sm backdrop-blur-sm transition hover:bg-white">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#170C79] text-white shadow-sm">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-headline text-lg font-black tracking-tight text-[#170C79]">Testify</span>
            </div>
          </div>

          <div className="w-full max-w-md">
            <div className="mb-10 text-left">
              <h2 className="mb-2 text-3xl font-bold tracking-tight text-[#0F172A]">
                {requires2FA ? 'Two-Factor Auth' : 'Teacher Portal'}
              </h2>
              <p className="font-medium text-[#475569]">
                {requires2FA ? 'Enter the code from your authenticator app.' : 'Please enter your credentials to continue'}
              </p>
            </div>

            {requires2FA ? (
              <form className="space-y-6" onSubmit={onVerify2FA}>
                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569]">
                    Verification Code
                  </label>
                  <div className="group relative">
                    <ShieldCheck className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] transition-colors group-focus-within:text-[#170C79]" />
                    <input
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-center text-lg font-bold tracking-[0.2em] text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15"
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
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#170C79] py-4 font-bold text-[#f4f1ff] shadow-lg shadow-[#170C79]/20 transition-all hover:bg-[#11085c] disabled:opacity-50"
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
                  className="w-full text-center text-sm font-bold text-[#475569] hover:text-[#170C79]"
                >
                  Back to Login
                </button>
              </form>
            ) : (
              <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569]" htmlFor="teacher-id">
                    Teacher ID
                  </label>
                  <div className="group relative">
                    <Badge className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] transition-colors group-focus-within:text-[#170C79]" />
                    <input
                      id="teacher-id"
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15"
                      placeholder="Enter your unique ID"
                      {...form.register('teacher_id')}
                    />
                  </div>
                  {form.formState.errors.teacher_id && (
                    <span className="block px-1 text-xs text-rose-600">{form.formState.errors.teacher_id.message}</span>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569]" htmlFor="password">
                    Password
                  </label>
                  <div className="group relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] transition-colors group-focus-within:text-[#170C79]" />
                    <input
                      id="password"
                      type="password"
                      className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15"
                      placeholder="••••••••"
                      {...form.register('password')}
                    />
                  </div>
                  {form.formState.errors.password && (
                    <span className="block px-1 text-xs text-rose-600">{form.formState.errors.password.message}</span>
                  )}
                </div>

                {alreadyLoggedIn && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                    <p className="text-sm font-medium text-rose-800">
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
                      className="mt-2 w-full text-xs font-bold text-rose-600 underline"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {!alreadyLoggedIn && (
                  <button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#170C79] py-4 font-bold text-[#f4f1ff] shadow-lg shadow-[#170C79]/20 transition-all hover:bg-[#11085c] hover:shadow-[#170C79]/40 active:scale-[0.98]"
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      <>
                        Login to Teacher Portal
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                )}
              </form>
            )}

            <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <Link href="/forgot-password" className="text-sm font-semibold text-[#170C79] transition-colors hover:text-[#11085c]">
                Forgot Password?
              </Link>

              <button type="button" className="text-sm font-semibold text-[#475569] transition-colors hover:text-[#0F172A]">
                Need Help?
              </button>
            </div>

            <div className="auth-support-card mt-12 flex items-center gap-4 rounded-xl border border-[#475569]/20 bg-[#8ACBD0] p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#170C79]/10">
                <ShieldCheck className="h-5 w-5 text-[#170C79]" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">Secure Access</h3>
                <p className="mt-0.5 text-[11px] text-[#475569]">Your teacher session is protected with enterprise-grade encryption.</p>
              </div>
            </div>
          </div>

          <div className="mt-auto w-full max-w-md pt-16">
            <div className="flex flex-col items-center justify-between gap-4 text-[11px] font-bold uppercase tracking-widest text-[#475569] sm:flex-row">
              <span>© 2026Testify Rajput's Project</span>
              <div className="flex gap-4">
                <button type="button" className="transition-colors hover:text-[#170C79]">Privacy</button>
                <button type="button" className="transition-colors hover:text-[#170C79]">Terms</button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default TeacherLogin
