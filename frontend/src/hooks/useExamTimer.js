import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

function formatMMSS(totalSeconds) {
  const safeSeconds = Math.max(totalSeconds, 0)
  const mins = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function useExamTimer(attemptId, active = false, onExpired) {
  const [remainingSeconds, setRemainingSeconds] = useState(null) // null = not loaded yet
  const [loading, setLoading] = useState(false)
  const expiredRef = useRef(false)

  // Store onExpired in a ref so the effect never re-runs when the parent re-renders
  // (e.g. when answers state changes on every keystroke)
  const onExpiredRef = useRef(onExpired)
  useEffect(() => { onExpiredRef.current = onExpired }, [onExpired])

  useEffect(() => {
    if (!active || !attemptId) {
      return undefined
    }

    let intervalId = null
    let mounted = true
    expiredRef.current = false

    const startCountdown = (initialSeconds) => {
      if (!mounted) return

      // Safety guard: don't start countdown if time is already up
      if (initialSeconds <= 0) {
        if (!expiredRef.current) {
          expiredRef.current = true
          onExpiredRef.current?.()
        }
        return
      }

      setRemainingSeconds(initialSeconds)

      intervalId = window.setInterval(() => {
        setRemainingSeconds((prev) => {
          // Guard: only tick if we have a real loaded value
          if (prev === null || prev === undefined) return prev

          const next = Math.max(0, prev - 1)
          if (next <= 0 && !expiredRef.current) {
            expiredRef.current = true
            // Use ref so this closure never becomes stale
            onExpiredRef.current?.()
          }
          return next
        })
      }, 1000)
    }

    const bootstrap = async () => {
      setLoading(true)
      try {
        const { data } = await studentAPI.getRemainingTime(attemptId)
        if (!mounted) return

        const seconds = Math.max(0, Number(data.remaining_seconds || 0))
        // Only start the countdown AFTER we have the server value
        startCountdown(seconds)
      } catch {
        if (mounted) {
          toast.error('Unable to fetch server timer.')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    void bootstrap()

    return () => {
      mounted = false
      if (intervalId) {
        window.clearInterval(intervalId)
      }
    }
  // Only re-run if attemptId or active changes — NOT when onExpired changes
  }, [attemptId, active])

  return {
    loading,
    remainingSeconds: remainingSeconds ?? 0,
    remainingLabel: formatMMSS(remainingSeconds ?? 0),
    danger: remainingSeconds !== null && remainingSeconds <= 300,
  }
}

export default useExamTimer
