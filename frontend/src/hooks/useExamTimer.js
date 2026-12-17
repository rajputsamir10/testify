import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

/**
 * Formats seconds into strict national CBT format: HH:MM:SS
 * (e.g. 02:45:18, 00:14:05, 00:00:00)
 */
function formatHHMMSS(totalSeconds) {
  const safeSeconds = Math.max(totalSeconds, 0)
  const hours = Math.floor(safeSeconds / 3600)
  const mins = Math.floor((safeSeconds % 3600) / 60)
  const secs = safeSeconds % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function useExamTimer(attemptId, active = false, onExpired) {
  const [remainingSeconds, setRemainingSeconds] = useState(null) // null = initial fetch pending
  const [loading, setLoading] = useState(false)
  const expiredRef = useRef(false)
  const targetEndTimeRef = useRef(null)

  // Keep onExpired updated in ref so interval never captures stale closures
  const onExpiredRef = useRef(onExpired)
  useEffect(() => { onExpiredRef.current = onExpired }, [onExpired])

  useEffect(() => {
    if (!active || !attemptId) {
      return undefined
    }

    let intervalId = null
    let syncIntervalId = null
    let mounted = true
    expiredRef.current = false

    // Sync with target wall-clock time every second (immune to CPU lag/drift)
    const tick = () => {
      if (!mounted || targetEndTimeRef.current === null) return

      const now = Date.now()
      const diffSeconds = Math.max(0, Math.round((targetEndTimeRef.current - now) / 1000))
      setRemainingSeconds(diffSeconds)

      if (diffSeconds <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpiredRef.current?.()
      }
    }

    const syncWithServer = async (isInitial = false) => {
      if (isInitial) setLoading(true)
      try {
        const { data } = await studentAPI.getRemainingTime(attemptId)
        if (!mounted) return

        const serverSeconds = Math.max(0, Number(data.remaining_seconds || 0))
        targetEndTimeRef.current = Date.now() + serverSeconds * 1000
        setRemainingSeconds(serverSeconds)

        if (serverSeconds <= 0 && !expiredRef.current) {
          expiredRef.current = true
          onExpiredRef.current?.()
          return
        }

        // Start countdown tick if not already running
        if (!intervalId && mounted) {
          intervalId = window.setInterval(tick, 1000)
        }
      } catch (err) {
        if (isInitial && mounted) {
          toast.error('Unable to synchronize server timer.')
        }
      } finally {
        if (isInitial && mounted) {
          setLoading(false)
        }
      }
    }

    // 1. Initial bootstrap
    void syncWithServer(true)

    // 2. Periodic background server re-synchronization every 60 seconds
    // Ensures client timer stays within ±1s of server atomic clock
    syncIntervalId = window.setInterval(() => {
      if (mounted && !expiredRef.current) {
        void syncWithServer(false)
      }
    }, 60000)

    return () => {
      mounted = false
      if (intervalId) window.clearInterval(intervalId)
      if (syncIntervalId) window.clearInterval(syncIntervalId)
    }
  }, [attemptId, active])

  return {
    loading,
    remainingSeconds: remainingSeconds ?? 0,
    remainingLabel: formatHHMMSS(remainingSeconds ?? 0),
    warning: remainingSeconds !== null && remainingSeconds <= 900 && remainingSeconds > 300, // 5-15 mins
    danger: remainingSeconds !== null && remainingSeconds <= 300, // < 5 mins
  }
}

export default useExamTimer
