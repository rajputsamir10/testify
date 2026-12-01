"use client"

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'react-toastify'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Badge,
  Building2,
  CircleHelp,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
  UserCog,
} from 'lucide-react'
import PasswordStrengthChecklist from '../../components/PasswordStrengthChecklist'
import { authAPI } from '../../api/authAPI'
import { setAuthTokens } from '../../utils/authStorage'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import { isPasswordStrong } from '../../utils/passwordRules'

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (value) => isPasswordStrong(value),
    'Password must include uppercase, lowercase, number, and special character',
  )

const signupSchema = z
  .object({
    full_name: z.string().min(2, 'Please enter your full name'),
    email: z.string().email('Please enter a valid email address'),
    otp: z.string().optional(),
    password: strongPasswordSchema,
    confirm_password: z.string().min(8, 'Please confirm your password'),
    organization_name: z.string().min(2, 'Please enter your organization name'),
    organization_email: z.string().email('Please enter a valid organization email'),
  })
  .refine((value) => value.password === value.confirm_password, {
    path: ['confirm_password'],
    message: 'Passwords do not match',
  })

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
})

function Input({ label, type = 'text', register, name, error, placeholder, icon: Icon }) {
  return (
    <label className="block space-y-2">
      <span className="block px-1 text-xs font-bold uppercase tracking-widest text-[#475569] dark:text-slate-300">{label}</span>
      <div className="group relative">
        {Icon ? <Icon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569] dark:text-slate-400 transition-colors group-focus-within:text-[#170C79] dark:group-focus-within:text-[#8ACBD0]" /> : null}
        <input
          type={type}
          placeholder={placeholder}
          className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 shadow-sm pl-12 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 transition-all focus:border-[#170C79] focus:outline-none focus:ring-4 focus:ring-[#170C79]/15 dark:bg-[#1a2945] dark:border-slate-600 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-[#8ACBD0] dark:focus:ring-[#8ACBD0]/20"
          {...register(name)}
        />
      </div>
      {error && <span className="mt-1 block text-xs text-rose-600">{error.message}</span>}
    </label>
  )
}

function AdminAuth() {
  const [tab, setTab] = useState('login')
  const router = useRouter()
  const { login } = useAuth()

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const signupForm = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      full_name: '',
      email: '',
      otp: '',
      password: '',
      confirm_password: '',
      organization_name: '',
      organization_email: '',
    },
  })

  const [otpSent, setOtpSent] = useState(false)
  const [otpVerified, setOtpVerified] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpResendSeconds, setOtpResendSeconds] = useState(0)
  const [emailExistsError, setEmailExistsError] = useState('')
  const [emailInactiveWarning, setEmailInactiveWarning] = useState(false)
  const previousSignupEmailRef = useRef('')

  // 2FA States
  const [requires2FA, setRequires2FA] = useState(false)
  const [tempUserData, setTempUserData] = useState(null)
  const [twoFactorToken, setTwoFactorToken] = useState('')
  const [verifying2FA, setVerifying2FA] = useState(false)

  const signupPassword = useWatch({ control: signupForm.control, name: 'password' }) || ''
  const signupConfirmPassword = useWatch({ control: signupForm.control, name: 'confirm_password' }) || ''
  const signupEmail = useWatch({ control: signupForm.control, name: 'email' }) || ''

  useEffect(() => {
    const normalizedEmail = signupEmail.trim().toLowerCase()
    if (
      previousSignupEmailRef.current
      && previousSignupEmailRef.current !== normalizedEmail
    ) {
      setOtpSent(false)
      setOtpVerified(false)
      setOtpResendSeconds(0)
      signupForm.setValue('otp', '')
    }
    previousSignupEmailRef.current = normalizedEmail

    // Real-time email validation
    const checkTimer = setTimeout(async () => {
      if (normalizedEmail && normalizedEmail.includes('@')) {
        try {
          const { data } = await authAPI.checkEmail({ email: normalizedEmail })
          if (data.exists && data.is_active) {
            // Active account — block signup entirely
            setEmailExistsError('This email is already registered. Please login instead.')
            setEmailInactiveWarning(false)
            setOtpSent(false)
            setOtpVerified(false)
          } else if (data.exists && !data.is_active) {
            // Account exists but deactivated/blocked by admin — hard block
            setEmailExistsError('This account has been deactivated. Please contact support.')
            setEmailInactiveWarning(false)
            setOtpSent(false)
            setOtpVerified(false)
          } else {
            // Fresh email — clear all states
            setEmailExistsError('')
            setEmailInactiveWarning(false)
          }
        } catch (e) {
          setEmailExistsError('')
          setEmailInactiveWarning(false)
        }
      } else {
        setEmailExistsError('')
        setEmailInactiveWarning(false)
      }
    }, 500)

    return () => clearTimeout(checkTimer)
  }, [signupEmail, signupForm])

  useEffect(() => {
    if (otpResendSeconds <= 0) {
      return undefined
    }

    const timerId = window.setInterval(() => {
      setOtpResendSeconds((current) => {
        if (current <= 1) {
          window.clearInterval(timerId)
          return 0
        }
        return current - 1
      })
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [otpResendSeconds])

  const disableSignupSubmit =
    !isPasswordStrong(signupPassword) ||
    !signupPassword ||
    !signupConfirmPassword ||
    signupPassword !== signupConfirmPassword ||
    !otpVerified

  const onSendSignupOtp = async () => {
    const email = signupForm.getValues('email')
    if (!email) {
      toast.error('Please enter admin email first')
      return
    }

    if (emailExistsError) {
      toast.error('This email is already registered')
      return
    }

    try {
      setOtpBusy(true)
      await authAPI.requestAdminSignupOtp({ email })
      setOtpSent(true)
      setOtpVerified(false)
      setOtpResendSeconds(60)
      toast.success('Verification code sent to your email')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to send verification code'))
    } finally {
      setOtpBusy(false)
    }
  }

  const onVerifySignupOtp = async () => {
    const email = signupForm.getValues('email')
    const otp = (signupForm.getValues('otp') || '').trim()

    if (!email) {
      toast.error('Please enter admin email first')
      return
    }

    if (!otp || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit verification code')
      return
    }

    try {
      setOtpBusy(true)
      await authAPI.verifyAdminSignupOtp({ email, otp })
      setOtpVerified(true)
      toast.success('Email verified successfully')
    } catch (error) {
      setOtpVerified(false)
      toast.error(getErrorMessage(error, 'OTP verification failed'))
    } finally {
      setOtpBusy(false)
    }
  }

  const onLogin = async (values) => {
    try {
      const { data } = await authAPI.adminLogin(values)
      
      if (data.requires_2fa) {
        setRequires2FA(true)
        setTempUserData(data)
        toast.info('Two-Factor Authentication required')
        return
      }

      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Welcome back')
      router.push('/admin')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Admin login failed'))
    }
  }

  const onVerify2FA = async (e) => {
    e.preventDefault()
    if (twoFactorToken.length < 6) return
    
    setVerifying2FA(true)
    try {
      const { data } = await authAPI.loginVerify2FA({
        user_id: tempUserData.user_id,
        token: twoFactorToken,
        pre_auth_token: tempUserData.pre_auth_token,
      })
      
      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Login verified')
      router.push('/admin')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid 2FA code'))
    } finally {
      setVerifying2FA(false)
    }
  }

  const onSignup = async (values) => {
    if (!otpVerified) {
      toast.error('Please verify your email before creating workspace')
      return
    }

    try {
      const { data } = await authAPI.adminSignup(values)
      if (data.access || data.refresh) { setAuthTokens(data.access, data.refresh); }
      login(data.user, data.refresh, data.access)
      toast.success('Organization created')
      router.push('/admin')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Admin signup failed'))
    }
  }

  return (
    <div className="auth-page min-h-screen bg-slate-50 font-body text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#f8fafc]">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <section className="relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-[#070d18] p-8 text-white lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-1/2 lg:p-16">
          <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-indigo-600/25 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-cyan-600/20 blur-3xl" />

          <div className="relative z-10 w-full max-w-xl">
            <div className="mb-16 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg text-indigo-600">
                <GraduationCap className="h-7 w-7" />
              </div>
              <span className="font-headline text-3xl font-extrabold tracking-tight">Testify</span>
            </div>

            <div className="space-y-6">
              <h2 className="font-headline text-4xl font-extrabold leading-tight lg:text-6xl">
                Welcome back,
                <br />
                <span className="text-cyan-400">Administrator</span>
              </h2>
              <p className="max-w-md text-lg font-medium text-slate-300 opacity-90 lg:text-xl">
                Manage institutions, users, and global configurations from your central dashboard.
              </p>
            </div>

            <div className="mt-16 grid gap-6">
              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Manage Organizations</h4>
                  <p className="text-sm text-slate-400">Oversee all tenant structures and policies.</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">System Health</h4>
                  <p className="text-sm text-slate-400">Real-time metrics on platform performance.</p>
                </div>
              </div>

              <div className="group flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                  <UserCog className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-lg font-bold">Global User Control</h4>
                  <p className="text-sm text-slate-400">Comprehensive access management tools.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <main
          className={[
            'auth-panel flex flex-col items-center bg-slate-50 p-8 dark:bg-[#070d18] lg:min-h-screen lg:w-1/2 lg:p-16',
            tab === 'signup' ? 'lg:justify-start lg:overflow-visible' : 'lg:justify-center lg:overflow-visible',
          ].join(' ')}
        >
          <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm backdrop-blur-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="font-headline text-lg font-black tracking-tight text-slate-900 dark:text-white">Testify</span>
            </div>
          </div>

          <div className="auth-frame-card w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="mb-8">
              <h1 className="font-headline mb-2 text-3xl font-extrabold tracking-tight text-[#0F172A] dark:text-white">
                {requires2FA ? 'Two-Factor Auth' : 'Admin Portal'}
              </h1>
              <p className="font-medium text-[#475569] dark:text-slate-300">
                {requires2FA ? 'Enter the code from your authenticator app.' : 'Please authenticate to access the cockpit.'}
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
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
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
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                >
                  Back to Login
                </button>
              </form>
            ) : (
              <>
                <div className="auth-tabs mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    className={[
                      'rounded-lg px-3 py-2 text-sm font-semibold transition',
                      tab === 'login' ? 'bg-white text-[#0F172A] shadow dark:bg-slate-900 dark:text-white' : 'text-[#475569] dark:text-slate-400',
                    ].join(' ')}
                    onClick={() => setTab('login')}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    className={[
                      'rounded-lg px-3 py-2 text-sm font-semibold transition',
                      tab === 'signup' ? 'bg-white text-[#0F172A] shadow dark:bg-slate-900 dark:text-white' : 'text-[#475569] dark:text-slate-400',
                    ].join(' ')}
                    onClick={() => setTab('signup')}
                  >
                    Sign up
                  </button>
                </div>

                {tab === 'login' ? (
                  <form className="space-y-6" onSubmit={loginForm.handleSubmit(onLogin)}>
                    <Input
                      label="ADMIN EMAIL"
                      type="email"
                      register={loginForm.register}
                      name="email"
                      error={loginForm.formState.errors.email}
                      placeholder="Enter your email"
                      icon={Badge}
                    />

                    <Input
                      label="PASSWORD"
                      type="password"
                      register={loginForm.register}
                      name="password"
                      error={loginForm.formState.errors.password}
                      placeholder="••••••••"
                      icon={Lock}
                    />

                    <button
                      type="submit"
                      disabled={loginForm.formState.isSubmitting}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98]"
                    >
                      {loginForm.formState.isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Logging in...
                        </>
                      ) : (
                        <>
                          Login to Admin Portal
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <form className="space-y-4" onSubmit={signupForm.handleSubmit(onSignup)}>
                    <Input
                      label="FULL NAME"
                      register={signupForm.register}
                      name="full_name"
                      error={signupForm.formState.errors.full_name}
                      placeholder="Enter your name"
                      icon={Badge}
                    />
                    <Input
                      label="EMAIL"
                      type="email"
                      register={signupForm.register}
                      name="email"
                      error={emailExistsError ? { message: emailExistsError } : signupForm.formState.errors.email}
                      placeholder="Enter your email"
                      icon={Badge}
                    />

                    <button
                      type="button"
                      onClick={onSendSignupOtp}
                      disabled={otpBusy || !signupEmail || otpResendSeconds > 0 || !!emailExistsError}
                      className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-900/60 dark:bg-slate-900 dark:text-cyan-400 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {otpResendSeconds > 0
                        ? `Resend Verification Code (${otpResendSeconds}s)`
                        : otpSent
                          ? 'Resend Verification Code'
                          : 'Send Verification Code'}
                    </button>

                    {otpSent && (
                      <>
                        <Input
                          label="EMAIL VERIFICATION CODE"
                          register={signupForm.register}
                          name="otp"
                          error={signupForm.formState.errors.otp}
                          placeholder="Enter 6-digit code"
                          icon={Badge}
                        />
                        <button
                          type="button"
                          onClick={onVerifySignupOtp}
                          disabled={otpBusy || otpVerified}
                          className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {otpVerified ? 'Email Verified' : 'Verify Code'}
                        </button>
                      </>
                    )}
                    <Input
                      label="PASSWORD"
                      type="password"
                      register={signupForm.register}
                      name="password"
                      error={signupForm.formState.errors.password}
                      placeholder="Create password"
                      icon={Lock}
                    />
                    <PasswordStrengthChecklist password={signupPassword} />
                    <Input
                      label="CONFIRM PASSWORD"
                      type="password"
                      register={signupForm.register}
                      name="confirm_password"
                      error={signupForm.formState.errors.confirm_password}
                      placeholder="Re-enter password"
                      icon={Lock}
                    />
                    <Input
                      label="ORGANIZATION NAME"
                      register={signupForm.register}
                      name="organization_name"
                      error={signupForm.formState.errors.organization_name}
                      placeholder="Enter organization"
                      icon={Building2}
                    />
                    <Input
                      label="ORGANIZATION EMAIL"
                      type="email"
                      register={signupForm.register}
                      name="organization_email"
                      error={signupForm.formState.errors.organization_email}
                      placeholder="Enter organization email"
                      icon={Badge}
                    />

                    <button
                      type="submit"
                      disabled={disableSignupSubmit || signupForm.formState.isSubmitting}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {signupForm.formState.isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating workspace...
                        </>
                      ) : (
                        <>
                          Create admin workspace
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            )}

            <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
              <Link href="/forgot-password" className="text-xs font-bold text-indigo-600 dark:text-cyan-400 transition-colors hover:underline">
                Forgot Password?
              </Link>
              <div className="flex gap-4">
                <button type="button" className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-white">
                  <CircleHelp className="h-4 w-4" />
                  Need Help?
                </button>
                <button
                  type="button"
                  className="flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-white"
                  onClick={() => router.push('/')}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              </div>
            </div>
          </div>

          <div className="auth-support-card mt-6 flex w-full max-w-md items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Secure Access</h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Admin sessions are monitored for security and compliance.</p>
            </div>
          </div>

          <div className="mt-auto w-full max-w-md pt-16">
            <div className="flex items-center justify-center gap-4 text-[11px] font-bold uppercase tracking-widest text-[#475569]">
              <div className="flex gap-4">
                <button type="button" className="transition-colors hover:text-[#170C79]">Privacy</button>
                <button type="button" className="transition-colors hover:text-[#170C79]">Terms</button>
                <button type="button" className="transition-colors hover:text-[#170C79]">Status</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminAuth
