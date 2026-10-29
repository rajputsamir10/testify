import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const touchPoints = navigator.maxTouchPoints || 0
  return /android|iphone|ipad|ipod|mobile/i.test(ua) || touchPoints > 1
}

function isKioskClient() {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.sessionStorage?.getItem('testify_kiosk_mode') === '1' ||
    window.location?.search?.includes('kiosk=1') ||
    window.location?.search?.includes('mode=kiosk') ||
    (navigator?.userAgent && navigator.userAgent.includes('TestifyOS'))
  )
}

function useAntiCheat(attemptId, onAutoSubmit, active = true) {
  const [violations, setViolations] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const debounceRef = useRef(null)
  const processingRef = useRef(false)
  const mobileGraceRef = useRef(null)
  const mobileViolationCountRef = useRef(0)

  // Store latest values in refs so the main effect never needs to re-run on state changes
  const isLockedRef = useRef(false)
  const onAutoSubmitRef = useRef(onAutoSubmit)

  // Keep refs in sync without causing effect re-runs
  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])
  useEffect(() => { isLockedRef.current = isLocked }, [isLocked])

  useEffect(() => {
    if (!active || !attemptId) {
      return undefined
    }

    const reportViolation = async ({ forceSubmit = false } = {}) => {
      // Use ref — not state — to avoid re-registering listeners on every render
      if (processingRef.current || isLockedRef.current) {
        return
      }

      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId, { reason: 'tab_switch_or_window_blur' })
        const violationCount = Number(data?.violation_count || 0)
        setViolations(violationCount)

        if (data?.auto_submitted || forceSubmit) {
          setIsLocked(true)
          isLockedRef.current = true

          if (forceSubmit && !data?.auto_submitted) {
            try {
              await studentAPI.autoSubmitAttempt(attemptId)
            } catch {
              // Backend may already have submitted from violation logic.
            }
          }

          toast.error('Exam auto-submitted due to repeated tab switching.', {
            autoClose: false,
            closeOnClick: false,
          })
          onAutoSubmitRef.current?.('tab_violation')
          return
        }

        if (violationCount === 1 && !forceSubmit) {
          toast.warning('Warning: Leaving the exam tab is not allowed. Next violation will auto-submit.', {
            autoClose: false,
            closeOnClick: false,
          })
        }
      } catch (error) {
        toast.error(error?.response?.data?.detail || 'Unable to register violation')
      } finally {
        processingRef.current = false
      }
    }

    const scheduleViolation = () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      debounceRef.current = window.setTimeout(() => {
        void reportViolation()
      }, 300)
    }

    const scheduleMobileViolation = () => {
      if (mobileGraceRef.current) {
        return
      }
      mobileGraceRef.current = window.setTimeout(() => {
        mobileGraceRef.current = null
        mobileViolationCountRef.current += 1
        setViolations(mobileViolationCountRef.current)

        const count = mobileViolationCountRef.current
        const limit = 4
        if (count < limit) {
          toast.warning(`Stay on the exam screen. Warning ${count}/${limit - 1}.`, {
            autoClose: 6000,
          })
          return
        }

        void reportViolation({ forceSubmit: true })
      }, 5000)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (isMobileDevice()) {
          scheduleMobileViolation()
          return
        }
        scheduleViolation()
      }

      if (document.visibilityState === 'visible' && mobileGraceRef.current) {
        window.clearTimeout(mobileGraceRef.current)
        mobileGraceRef.current = null
        toast.warning('Stay on the exam screen. Next violation will be counted.', {
          autoClose: 6000,
        })
      }
    }

    const onWindowBlur = () => {
      // In mobile or Testify OS Kiosk mode, tabs and separate windows do not exist.
      // Blur events in kiosk mode are strictly internal UI focus changes (e.g. clicking Previous/Next buttons that become disabled).
      if (isMobileDevice() || isKioskClient()) {
        return
      }

      // On standard desktop browsers:
      // Allow 250ms for focus to settle between internal DOM elements (buttons, inputs, editors).
      // Only schedule a violation if the document actually lost focus or became hidden.
      window.setTimeout(() => {
        if (document.visibilityState === 'hidden' || (typeof document.hasFocus === 'function' && !document.hasFocus())) {
          scheduleViolation()
        }
      }, 250)
    }

    // RIGHT-CLICK: blocked everywhere — no exceptions
    const blockContextMenu = (event) => {
      event.preventDefault()
    }

    // COPY & CUT: blocked everywhere — students cannot copy question text
    const blockCopyCut = (event) => {
      event.preventDefault()
    }

    // PASTE: blocked everywhere — students must type manually, no pasting allowed
    const blockPaste = (event) => {
      event.preventDefault()
    }

    // KEYBOARD SHORTCUTS: block dev-tool, reload, search, and inspection shortcuts
    const preventRestrictedKeys = (event) => {
      const key = String(event.key || '').toLowerCase()
      const ctrlShiftI = event.ctrlKey && event.shiftKey && key === 'i'
      const ctrlShiftJ = event.ctrlKey && event.shiftKey && key === 'j'
      const ctrlShiftC = event.ctrlKey && event.shiftKey && key === 'c'
      const ctrlU = event.ctrlKey && key === 'u'
      const ctrlP = event.ctrlKey && key === 'p'
      const ctrlR = event.ctrlKey && key === 'r'
      const ctrlF = event.ctrlKey && key === 'f'
      const ctrlZ = event.ctrlKey && key === 'z'
      const ctrlY = event.ctrlKey && key === 'y'
      const f12 = key === 'f12'
      const f5 = key === 'f5'

      if (ctrlShiftI || ctrlShiftJ || ctrlShiftC || ctrlU || ctrlP || ctrlR || ctrlF || ctrlZ || ctrlY || f12 || f5) {
        event.preventDefault()
      }
    }

    let appStateHandle = null
    let backButtonHandle = null

    if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
      App.addListener('appStateChange', (state) => {
        if (!state.isActive) {
          scheduleMobileViolation()
        }
      }).then((handle) => {
        appStateHandle = handle
      }).catch(() => {})

      App.addListener('backButton', () => {
        toast.warning('Back navigation is disabled during the exam.')
      }).then((handle) => {
        backButtonHandle = handle
      }).catch(() => {})
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('contextmenu', blockContextMenu)
    document.addEventListener('copy', blockCopyCut)
    document.addEventListener('cut', blockCopyCut)
    document.addEventListener('paste', blockPaste)
    document.addEventListener('keydown', preventRestrictedKeys)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('contextmenu', blockContextMenu)
      document.removeEventListener('copy', blockCopyCut)
      document.removeEventListener('cut', blockCopyCut)
      document.removeEventListener('paste', blockPaste)
      document.removeEventListener('keydown', preventRestrictedKeys)

      if (appStateHandle) {
        appStateHandle.remove()
      }
      if (backButtonHandle) {
        backButtonHandle.remove()
      }

      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      if (mobileGraceRef.current) {
        window.clearTimeout(mobileGraceRef.current)
      }
    }
  // Only re-run if attemptId or active changes — never on state changes
  }, [attemptId, active])

  return { violations, isLocked }
}

export default useAntiCheat
