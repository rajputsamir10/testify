import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

function useAntiCheat(attemptId, onAutoSubmit, active = true) {
  const [violations, setViolations] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const debounceRef = useRef(null)
  const processingRef = useRef(false)
  // Store latest values in refs so the effect never needs to re-run
  const isLockedRef = useRef(false)
  const onAutoSubmitRef = useRef(onAutoSubmit)

  // Keep refs in sync without causing effect re-runs
  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])
  useEffect(() => { isLockedRef.current = isLocked }, [isLocked])

  useEffect(() => {
    if (!active || !attemptId) {
      return undefined
    }

    const reportViolation = async () => {
      // Use ref — not state — to avoid re-registering listeners
      if (processingRef.current || isLockedRef.current) {
        return
      }

      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId)
        const violationCount = Number(data?.violation_count || 0)
        setViolations(violationCount)

        if (data?.auto_submitted) {
          setIsLocked(true)
          isLockedRef.current = true

          // Keep endpoint behavior explicit from client side as a hard enforcement signal.
          try {
            await studentAPI.autoSubmitAttempt(attemptId)
          } catch {
            // Backend may already have submitted from violation logic.
          }

          toast.error('Exam auto-submitted due to repeated tab switching.', {
            autoClose: false,
            closeOnClick: false,
          })
          onAutoSubmitRef.current?.('tab_violation')
          return
        }

        if (violationCount === 1) {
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

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        scheduleViolation()
      }
    }

    const onWindowBlur = () => {
      scheduleViolation()
    }

    // Only block clipboard actions outside of text inputs/textareas so students can type freely
    const preventClipboardOrMenu = (event) => {
      const tag = (event.target?.tagName || '').toLowerCase()
      if (tag === 'textarea' || tag === 'input') return
      event.preventDefault()
    }

    const preventRestrictedKeys = (event) => {
      const key = String(event.key || '').toLowerCase()
      const ctrlShiftI = event.ctrlKey && event.shiftKey && key === 'i'
      const ctrlShiftJ = event.ctrlKey && event.shiftKey && key === 'j'
      const ctrlU = event.ctrlKey && key === 'u'
      const ctrlP = event.ctrlKey && key === 'p'
      const f12 = key === 'f12'

      if (ctrlShiftI || ctrlShiftJ || ctrlU || ctrlP || f12) {
        event.preventDefault()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)
    document.addEventListener('contextmenu', preventClipboardOrMenu)
    document.addEventListener('copy', preventClipboardOrMenu)
    document.addEventListener('paste', preventClipboardOrMenu)
    document.addEventListener('cut', preventClipboardOrMenu)
    document.addEventListener('keydown', preventRestrictedKeys)

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
      document.removeEventListener('contextmenu', preventClipboardOrMenu)
      document.removeEventListener('copy', preventClipboardOrMenu)
      document.removeEventListener('paste', preventClipboardOrMenu)
      document.removeEventListener('cut', preventClipboardOrMenu)
      document.removeEventListener('keydown', preventRestrictedKeys)

      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
    }
  // Only re-run if attemptId or active changes — never on state changes
  }, [attemptId, active])

  return { violations, isLocked }
}

export default useAntiCheat
