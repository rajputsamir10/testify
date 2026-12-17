"use client"

import { useState, useEffect } from 'react'
import { CheckCircle2, RefreshCw, Power, Lock, ShieldCheck, Wifi, Battery, Clock, AlertCircle } from 'lucide-react'

/**
 * Multi-Shift Terminal Turnover Modal
 * Enables instantaneous student-to-student handover between exam shifts (Shift 1 -> Shift 2 -> Shift 3)
 * without requiring hardware reboot or technician intervention.
 * 
 * Features:
 * 1. Automatic 20-second countdown to prepare the station for the next candidate.
 * 2. Instant cache/session/token purge from memory.
 * 3. Supervisor Master PIN (8821) panel for End-of-Day Power Off and Diagnostics.
 */
export default function ShiftTurnoverModal({ candidateData, onResetSession }) {
  const [secondsRemaining, setSecondsRemaining] = useState(20)
  const [showInvigilatorModal, setShowInvigilatorModal] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState(false)
  const [isSupervisorUnlocked, setIsSupervisorUnlocked] = useState(false)
  const [isPoweringDown, setIsPoweringDown] = useState(false)

  // Countdown timer to automatically reset for next candidate
  useEffect(() => {
    if (isSupervisorUnlocked || isPoweringDown) return
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          executeCleanReset()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isSupervisorUnlocked, isPoweringDown])

  // Complete memory & session scrub
  const executeCleanReset = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.clear()
        sessionStorage.clear()
        // Delete all cookies
        document.cookie.split(';').forEach((cookie) => {
          const eqPos = cookie.indexOf('=')
          const name = eqPos > -1 ? cookie.substr(0, eqPos) : cookie
          document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
        })
        // Hard redirect to fresh student login with kiosk flag
        window.location.href = '/student-login?kiosk=1'
      }
    } catch {
      window.location.href = '/student-login?kiosk=1'
    }
  }

  const handleVerifyPin = (e) => {
    e.preventDefault()
    if (pinInput.trim() === '8821') {
      setIsSupervisorUnlocked(true)
      setPinError(false)
    } else {
      setPinError(true)
      setPinInput('')
    }
  }

  const handlePowerOff = () => {
    setIsPoweringDown(true)
    // Send clean shutdown request to local kiosk hook if available, or print clean screen
    try {
      fetch('http://127.0.0.1:8080/poweroff', { method: 'POST' }).catch(() => {})
    } catch {}
  }

  if (isPoweringDown) {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950 p-6 text-center text-white select-none">
        <div className="max-w-md space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
            <Power className="h-8 w-8 animate-pulse" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-white">Powering Down Examination Station</h2>
          <p className="text-sm text-slate-400">
            All exam data has been submitted and verified. The terminal is shutting down cleanly.
          </p>
          <div className="mx-auto h-1 w-32 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-full bg-rose-500 animate-[pulse_1s_infinite]" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-md select-none text-slate-800">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700/50 bg-white shadow-2xl">
        {/* Header Ribbon */}
        <div className="bg-[#103b64] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-300" />
              <span className="text-xs font-bold uppercase tracking-wider text-teal-200">Testify CBT Terminal</span>
            </div>
            <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 font-mono text-xs font-semibold text-teal-300">
              Shift Turnover Ready
            </span>
          </div>
        </div>

        {/* Submission Confirmation Body */}
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 shadow-inner">
            <CheckCircle2 className="h-10 w-10" />
          </div>

          <h2 className="text-2xl font-black text-slate-900">Exam Submitted Successfully</h2>
          <p className="mt-1 text-xs text-slate-500">
            Your responses have been cryptographically sealed and synced to the evaluation server.
          </p>

          {/* Candidate Receipt Card */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Candidate Name</span>
                <p className="font-bold text-slate-800 text-sm">{candidateData?.name || 'Registered Candidate'}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Roll / ID Number</span>
                <p className="font-mono font-bold text-slate-800 text-sm">{candidateData?.roll || 'CBT-ROLL-ID'}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Examination Title</span>
                <p className="font-semibold text-slate-700 truncate">{candidateData?.examTitle || 'Competitive Exam'}</p>
              </div>
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px] tracking-wider">Submission Time</span>
                <p className="font-mono font-semibold text-slate-700">{candidateData?.submittedAt || new Date().toLocaleTimeString()}</p>
              </div>
            </div>
          </div>

          {/* Shift 2 / Next Candidate Preparation Banner */}
          <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-center">
            <p className="text-xs font-semibold text-teal-900">
              Station is preparing for the <span className="font-bold text-teal-700">Next Shift Candidate</span>
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-teal-600">
              Auto-Reset in {secondsRemaining}s
            </p>
            <p className="mt-1 text-[11px] text-teal-800/80">
              Please collect your belongings and vacate the testing station quietly.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-center">
            <button
              type="button"
              onClick={executeCleanReset}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#103b64] px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-[#0d2a4a] sm:w-auto"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Ready for Next Candidate Now</span>
            </button>
          </div>
        </div>

        {/* Footer: Discreet Supervisor Master PIN Access */}
        <div className="border-t border-slate-100 bg-slate-50 px-6 py-3 flex items-center justify-between text-[11px] text-slate-500">
          <span>Terminal Status: Secure & Synchronized</span>
          {!isSupervisorUnlocked ? (
            <button
              type="button"
              onClick={() => setShowInvigilatorModal(true)}
              className="flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              <Lock className="h-3 w-3" />
              <span>Invigilator Master Panel</span>
            </button>
          ) : (
            <span className="font-bold text-emerald-600 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              Supervisor Mode Unlocked
            </span>
          )}
        </div>

        {/* Supervisor Unlocked Actions Bar */}
        {isSupervisorUnlocked && (
          <div className="border-t border-amber-200 bg-amber-50/70 p-4">
            <p className="text-xs font-bold text-amber-900 mb-2">Supervisor Administrative Controls:</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={executeCleanReset}
                className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Instant Shift Reset</span>
              </button>
              <button
                type="button"
                onClick={handlePowerOff}
                className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Power className="h-3.5 w-3.5" />
                <span>Power Off Station (End of Day)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invigilator Master PIN Prompt Modal */}
      {showInvigilatorModal && !isSupervisorUnlocked && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-300 bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-slate-900 mb-2">
              <Lock className="h-5 w-5 text-[#103b64]" />
              <h3 className="font-bold text-sm">Invigilator Authorization</h3>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Enter 4-digit Master Supervisor PIN to access station turnover and shutdown options:
            </p>
            <form onSubmit={handleVerifyPin} className="space-y-3">
              <input
                type="password"
                maxLength={4}
                autoFocus
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value)
                  setPinError(false)
                }}
                placeholder="Enter PIN (e.g. 8821)"
                className="w-full text-center tracking-[0.5em] font-mono text-lg font-bold rounded-lg border border-slate-300 p-2 focus:border-[#103b64] focus:outline-none"
              />
              {pinError && (
                <p className="text-[11px] font-bold text-rose-600 flex items-center gap-1 justify-center">
                  <AlertCircle className="h-3 w-3" /> Invalid Invigilator PIN. Please try again.
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvigilatorModal(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#103b64] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0d2a4a]"
                >
                  Authorize
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
