"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'react-toastify'
import AuthFrame from '../../components/AuthFrame'
import { authAPI } from '../../api/authAPI'
import { getErrorMessage } from '../../utils/errors'

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  otp: z.string().length(6, 'Please enter the 6-digit verification code'),
})

function VerifyOTP() {
  const router = useRouter()
  const storedEmail = typeof window !== 'undefined' ? window.sessionStorage.getItem('reset_email') || '' : ''
  const storedRole = typeof window !== 'undefined' ? window.sessionStorage.getItem('reset_role') || '' : ''

  const [resendCooldown, setResendCooldown] = useState(30)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: storedEmail,
      otp: '',
      role: storedRole,
    },
  })

  const handleResendOtp = async () => {
    const emailVal = form.getValues('email') || storedEmail
    if (!emailVal) {
      toast.error('Please enter your email to resend OTP')
      return
    }

    setResending(true)
    try {
      const payload = {
        identifier: emailVal,
        ...(storedRole ? { role: storedRole } : {}),
      }
      await authAPI.forgotPassword(payload)
      toast.success('New OTP sent to your email')
      setResendCooldown(60)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to resend OTP'))
    } finally {
      setResending(false)
    }
  }

  const onSubmit = async (values) => {
    try {
      const resetRole = sessionStorage.getItem('reset_role') || ''
      const payload = {
        email: values.email,
        otp: values.otp,
        ...(resetRole ? { role: resetRole } : {}),
      }
      const { data } = await authAPI.verifyOtp(payload)
      if (data?.reset_token) {
        sessionStorage.setItem('reset_token', data.reset_token)
      }
      sessionStorage.setItem('reset_email', values.email)
      toast.success('OTP verified')
      router.push('/reset-password')
    } catch (error) {
      toast.error(getErrorMessage(error, 'OTP verification failed'))
    }
  }

  return (
    <AuthFrame title="Verify OTP" subtitle="Step 2 of 3: enter your 6-digit OTP" tone="marine">
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Email</span>
          <input
            type="email"
            className="auth-input w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            {...form.register('email')}
          />
          {form.formState.errors.email && (
            <span className="mt-1 block text-xs text-rose-600">{form.formState.errors.email.message}</span>
          )}
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">6-Digit OTP</span>
          <input
            className="auth-input w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-lg font-bold tracking-[0.35em] text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            placeholder="••••••"
            maxLength={6}
            {...form.register('otp')}
          />
          {form.formState.errors.otp && (
            <span className="mt-1 block text-xs text-rose-600">{form.formState.errors.otp.message}</span>
          )}
        </label>

        <button
          type="submit"
          className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:brightness-105"
        >
          Verify OTP
        </button>

        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            onClick={() => router.push('/forgot-password')}
            className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
          >
            Change Email
          </button>
          <button
            type="button"
            disabled={resendCooldown > 0 || resending}
            onClick={handleResendOtp}
            className="font-bold text-indigo-600 transition hover:text-indigo-800 disabled:opacity-50 dark:text-cyan-400 dark:hover:text-cyan-300"
          >
            {resending
              ? 'Sending OTP...'
              : resendCooldown > 0
              ? `Resend OTP in ${resendCooldown}s`
              : 'Resend OTP'}
          </button>
        </div>
      </form>
    </AuthFrame>
  )
}

export default VerifyOTP