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
  Bolt,
  GraduationCap,
  Headset,
  Key,
  Loader2,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { authAPI } from '../../api/authAPI'
import { adminAPI } from '../../api/adminAPI'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import { setAuthTokens } from '../../utils/authStorage'
import {
  clearStationSession,
  fetchLocalHardwareAttestation,
  loadStationSession,
  saveStationSession,
} from '../../utils/stationSigner'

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

  // Testify OS Kiosk & Station Activation Sentry
  const [isStationUnlocked, setIsStationUnlocked] = useState(() => {
    if (typeof window === 'undefined') return false
    const existing = loadStationSession()
    return sessionStorage.getItem('testify_station_unlocked') === '1' && existing?.status === 'approved'
  })
  const [pendingStation, setPendingStation] = useState(() => {
    if (typeof window === 'undefined') return null
    const existing = loadStationSession()
    return existing?.status === 'pending' ? existing : null
  })
  const [stationKeyInput, setStationKeyInput] = useState('')
  const [verifyingStationKey, setVerifyingStationKey] = useState(false)
  const [stationKeyError, setStationKeyError] = useState('')

  const [isKiosk, setIsKiosk] = useState(() => {
    if (initialKiosk) return true
    if (typeof window === 'undefined') return false
    const search = window.location.search || ''
    if (search.includes('kiosk=1') || search.includes('station=1')) return true
    const ua = navigator.userAgent || ''
    return Boolean(ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua))
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const search = window.location.search || ''
    const ua = navigator.userAgent || ''
    const isKioskMode = Boolean(
      search.includes('kiosk=1') ||
      search.includes('station=1') ||
      (ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua))
    )

    if (isKioskMode) {
      sessionStorage.setItem('testify_kiosk_mode', '1')
      if (!isKiosk) {
        setIsKiosk(true)
      }
    } else {
      sessionStorage.removeItem('testify_kiosk_mode')
    }
  }, [isKiosk])

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { roll_number: '', password: '' },
  })

  useEffect(() => {
    if (!pendingStation?.stationId || isStationUnlocked) return undefined
    const timer = window.setInterval(async () => {
      try {
        const { data } = await adminAPI.getStationStatus(pendingStation.stationId)
        if (data?.status === 'approved') {
          saveStationSession({ ...pendingStation, status: 'approved' })
          sessionStorage.setItem('testify_station_unlocked', '1')
          setPendingStation(null)
          setIsStationUnlocked(true)
          toast.success('Station approved by invigilator!')
        } else if (data?.status === 'revoked') {
          clearStationSession()
          setPendingStation(null)
          setStationKeyError('Station request was revoked by invigilator.')
        }
      } catch {
        // Retry on next poll tick
      }
    }, 3000)
    return () => window.clearInterval(timer)
  }, [pendingStation, isStationUnlocked])

  const onUnlockStation = async (e) => {
    e.preventDefault()
    const cleanKey = stationKeyInput.trim().toUpperCase()
    if (!cleanKey) {
      setStationKeyError('Please enter a station key')
      return
    }
    setVerifyingStationKey(true)
    setStationKeyError('')
    try {
      const att = await fetchLocalHardwareAttestation()
      const { data } = await adminAPI.registerEphemeralStation({
        station_key: cleanKey,
        public_key: att.publicKeyHex,
        os_digest: att.osDigest,
        hardware_attestation: att.hardwareAttestation,
        label: att.usingRootAgent ? 'Testify OS Hardware Kiosk' : 'Testify Browser Kiosk',
      })
      const session = {
        stationId: data.id,
        secretKeyHex: att.secretKeyHex,
        usingRootAgent: att.usingRootAgent,
        osDigest: att.osDigest,
        pairingCode: data.pairing_code,
        status: data.status || 'pending',
        label: data.label,
      }
      saveStationSession(session)
      if (session.status === 'approved') {
        sessionStorage.setItem('testify_station_unlocked', '1')
        setIsStationUnlocked(true)
        toast.success('Station Verified')
      } else {
        setPendingStation(session)
        toast.info('Station registered. Waiting for invigilator approval.')
      }
    } catch (err) {
      setStationKeyError(
        getErrorMessage(
          err,
          'Invalid or expired Station Key. Please contact your Institution Admin.'
        )
      )
    } finally {
      setVerifyingStationKey(false)
    }
  }

  const onSubmit = async (values, force = false) => {
    const isForce = force === true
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

      if (data.access || data.refresh) {
        setAuthTokens(data.access, data.refresh)
      }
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
        token: twoFactorToken,
        pre_auth_token: tempUserData.pre_auth_token,
      })

      if (data.access || data.refresh) {
        setAuthTokens(data.access, data.refresh)
      }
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
    <div className="auth-page min-h-screen bg-slate-50 font-body text-slate-900 transition-colors duration-200 dark:bg-[#070d18] dark:text-[#f8fafc]">
      <div className={`flex min-h-screen flex-col ${isKiosk ? 'items-center justify-center p-4' : 'lg:flex-row'}`}>
        {/* Left marketing panel: ONLY rendered on standard web */}
        {!isKiosk && (
          <section className="hide-in-kiosk relative hidden items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-[#070d18] p-8 text-white lg:flex lg:w-1/2 lg:p-16">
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
                  <span className="text-cyan-400">Candidate</span>
                </h2>
                <p className="max-w-md text-lg font-medium text-slate-300 opacity-90 lg:text-xl">
                  Your portal to academic excellence. Access your assessments and track your progress in real-time.
                </p>
              </div>

              <div className="mt-16 grid gap-6">
                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Secure Testing</h4>
                    <p className="text-sm text-slate-400">Proctored and encrypted environment</p>
                  </div>
                </div>

                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                    <Bolt className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">Instant Results</h4>
                    <p className="text-sm text-slate-400">Immediate feedback after submission</p>
                  </div>
                </div>

                <div className="group flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 transition-all group-hover:bg-white group-hover:text-indigo-600">
                    <Headset className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-lg font-bold">24/7 Support</h4>
                    <p className="text-sm text-slate-400">Dedicated help desk for technical assistance</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        <main
          className={`auth-panel flex flex-col items-center justify-center bg-slate-50 p-4 sm:p-8 dark:bg-[#070d18] ${
            isKiosk ? 'kiosk-center-panel w-full max-w-lg min-h-0 py-8' : 'min-h-screen lg:w-1/2 lg:p-16'
          }`}
        >
          {!isKiosk && (
            <div className="hide-in-kiosk mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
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
                <span className="font-headline text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  Testify
                </span>
              </div>
            </div>
          )}

          {isKiosk && (
            <div className="show-in-kiosk mb-6 flex flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/30">
                <GraduationCap className="h-9 w-9" />
              </div>
              <h2 className="font-headline mt-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                Testify Examination Portal
              </h2>
              {isStationUnlocked ? (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Station Verified
                </span>
              ) : (
                <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                  <Lock className="h-3.5 w-3.5" /> Station Authorization Required
                </span>
              )}
            </div>
          )}

          <div className="auth-frame-card w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8 backdrop-blur-md dark:border-slate-800 dark:bg-[#0c1626]">
            {isKiosk && !isStationUnlocked ? (
              // Station Sentry Gate for Kiosk
              <div>
                <div className="mb-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
                    <Terminal className="h-6 w-6" />
                  </div>
                  <h1 className="font-headline mb-1.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    Station Sentry Unlock
                  </h1>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Enter Today&apos;s Lab Station Key from your institution admin dashboard to unlock this terminal.
                  </p>
                </div>

                {pendingStation ? (
                  <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 text-center dark:border-indigo-900/50 dark:bg-indigo-950/30">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-cyan-300">
                      Awaiting Invigilator Approval
                    </p>
                    <div className="font-mono text-3xl font-black tracking-[0.25em] text-slate-900 dark:text-white">
                      {pendingStation.pairingCode}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Show this pairing code to your invigilator or teacher to approve this device in their Live Monitor.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        clearStationSession()
                        setPendingStation(null)
                      }}
                      className="text-xs font-bold text-slate-500 underline hover:text-slate-700 dark:text-slate-400"
                    >
                      Cancel &amp; Re-enter Station Key
                    </button>
                  </div>
                ) : (
                <form className="space-y-5" onSubmit={onUnlockStation}>
                  <div className="space-y-2">
                    <label className="block px-1 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">
                      Today&apos;s Station Key
                    </label>
                    <div className="group relative">
                      <Key className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400" />
                      <input
                        className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-4 text-center font-mono text-xl font-black uppercase tracking-[0.2em] text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-600 dark:bg-[#1a2945] dark:text-white dark:placeholder:text-slate-500 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20"
                        placeholder="TK-XXXX-XXXX"
                        maxLength={14}
                        value={stationKeyInput}
                        onChange={(e) => setStationKeyInput(e.target.value.toUpperCase())}
                      />
                    </div>
                    {stationKeyError && (
                      <p className="px-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {stationKeyError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={verifyingStationKey || !stationKeyInput.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50"
                  >
                    {verifyingStationKey ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying Station...
                      </>
                    ) : (
                      <>
                        Authorize Station
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <p className="text-center text-[11px] font-medium text-slate-400">
                    Station key rotates daily on the Institution Admin dashboard.
                  </p>
                </form>
                )}
              </div>
            ) : (
              // Candidate Login Form
              <>
                <div className="mb-8">
                  <h1 className="font-headline mb-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {requires2FA ? 'Two-Factor Auth' : isKiosk ? 'Candidate Sign In' : 'Candidate Login'}
                  </h1>
                  <p className="font-medium text-slate-500 dark:text-slate-300">
                    {requires2FA
                      ? 'Enter the code from your authenticator app.'
                      : 'Please enter your credentials to begin examination.'}
                  </p>
                </div>

                {requires2FA ? (
                  <form className="space-y-6" onSubmit={onVerify2FA}>
                    <div className="space-y-2">
                      <label className="block px-1 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">
                        Verification Code
                      </label>
                      <div className="group relative">
                        <ShieldCheck className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400" />
                        <input
                          className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-4 text-center text-lg font-bold tracking-[0.2em] text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-600 dark:bg-[#1a2945] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20"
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
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98]"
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
                  <form
                    className="space-y-6"
                    onSubmit={form.handleSubmit((values) => onSubmit(values, false))}
                  >
                    <div className="space-y-2">
                      <label className="block px-1 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">
                        Roll Number
                      </label>
                      <div className="group relative">
                        <GraduationCap className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400" />
                        <input
                          className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-600 dark:bg-[#1a2945] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20"
                          placeholder="e.g. 2024CS101"
                          {...form.register('roll_number')}
                        />
                      </div>
                      {form.formState.errors.roll_number && (
                        <span className="block px-1 text-xs text-rose-600">
                          {form.formState.errors.roll_number.message}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="block px-1 text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-300">
                        Password
                      </label>
                      <div className="group relative">
                        <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-cyan-400" />
                        <input
                          type="password"
                          className="auth-input w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/15 dark:border-slate-600 dark:bg-[#1a2945] dark:text-white dark:placeholder:text-slate-400 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20"
                          placeholder="••••••••"
                          {...form.register('password')}
                        />
                      </div>
                      {form.formState.errors.password && (
                        <span className="block px-1 text-xs text-rose-600">
                          {form.formState.errors.password.message}
                        </span>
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
                          className="mt-2 w-full text-xs font-bold text-rose-600 underline dark:text-rose-400"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {!alreadyLoggedIn && (
                      <button
                        type="submit"
                        disabled={form.formState.isSubmitting}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3.5 font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:scale-[1.01] active:scale-[0.98]"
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
                    <Link
                      href="/forgot-password"
                      className="text-xs font-bold text-indigo-600 transition-colors hover:underline dark:text-cyan-400"
                    >
                      Forgot Password?
                    </Link>

                    <button
                      type="button"
                      className="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    >
                      Need Help?
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="auth-support-card mt-6 flex w-full max-w-md items-center gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-[#0c1626]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                Secure Connection
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Your assessment session is encrypted and monitored.
              </p>
            </div>
          </div>

          {!isKiosk && (
            <div className="mt-auto w-full max-w-md pt-12 pb-4">
              <div className="flex items-center justify-center gap-4 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                <div className="flex gap-4">
                  <button type="button" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    Privacy
                  </button>
                  <button type="button" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    Terms
                  </button>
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