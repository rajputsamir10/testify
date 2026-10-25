import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

const OFFLINE_GRACE_SECONDS = 45

export default function useNetworkGuard(attemptId, onAutoSubmit, active = true) {
  const [isOffline, setIsOffline] = useState(false)
  const [offlineSecondsLeft, setOfflineSecondsLeft] = useState(OFFLINE_GRACE_SECONDS)
  const [networkViolations, setNetworkViolations] = useState(0)

  const isOfflineRef = useRef(false)
  const timerRef = useRef(null)
  const pingIntervalRef = useRef(null)
  const pendingViolationRef = useRef(false)
  const processingViolationRef = useRef(false)
  const onAutoSubmitRef = useRef(onAutoSubmit)

  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit
  }, [onAutoSubmit])

  // Function to report violation to backend
  const reportNetworkViolation = useCallback(async () => {
    if (!attemptId || processingViolationRef.current) return
    processingViolationRef.current = true

    try {
      const { data } = await studentAPI.recordViolation(attemptId, { reason: 'prolonged_network_disconnection' })
      pendingViolationRef.current = false
      const count = Number(data?.violation_count || 0)
      setNetworkViolations(count)

      if (data?.auto_submitted) {
        toast.error(`Exam auto-submitted due to prolonged network disconnection.`, {
          autoClose: false,
          closeOnClick: false,
        })
        onAutoSubmitRef.current?.('network_violation')
      } else {
        toast.warning(`⚠️ Network disconnection violation recorded (${count}/2). Next violation will auto-submit.`, {
          autoClose: 8000,
        })
      }
    } catch (err) {
      // If network call failed because still offline, queue for when connection resumes
      pendingViolationRef.current = true
    } finally {
      processingViolationRef.current = false
    }
  }, [attemptId])

  const handleOffline = useCallback(() => {
    if (isOfflineRef.current) return
    isOfflineRef.current = true
    setIsOffline(true)
    setOfflineSecondsLeft(OFFLINE_GRACE_SECONDS)

    let remaining = OFFLINE_GRACE_SECONDS
    if (timerRef.current) clearInterval(timerRef.current)

    timerRef.current = setInterval(() => {
      remaining -= 1
      setOfflineSecondsLeft(remaining)

      if (remaining <= 0) {
        clearInterval(timerRef.current)
        timerRef.current = null
        pendingViolationRef.current = true
        void reportNetworkViolation()
      }
    }, 1000)
  }, [reportNetworkViolation])

  const handleOnline = useCallback(() => {
    if (!isOfflineRef.current) return
    isOfflineRef.current = false
    setIsOffline(false)

    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    setOfflineSecondsLeft(OFFLINE_GRACE_SECONDS)

    toast.success('Internet connection restored. Questions unlocked.', { autoClose: 3000 })

    // Flush any pending violation that occurred during disconnection
    if (pendingViolationRef.current) {
      void reportNetworkViolation()
    }
  }, [reportNetworkViolation])

  const checkConnectivity = useCallback(async () => {
    if (!active || !attemptId) return
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (!isOfflineRef.current) handleOffline()
      return
    }

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 2500)
      await fetch('/models/tiny_face_detector_model-weights_manifest.json', {
        method: 'HEAD',
        cache: 'no-store',
        signal: controller.signal,
      })
      clearTimeout(timeoutId)

      if (isOfflineRef.current) {
        handleOnline()
      }
    } catch {
      if (!isOfflineRef.current && typeof navigator !== 'undefined' && !navigator.onLine) {
        handleOffline()
      }
    }
  }, [active, attemptId, handleOffline, handleOnline])

  useEffect(() => {
    if (!active || !attemptId) return

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    // Check every 6 seconds for silent internet drops
    pingIntervalRef.current = setInterval(() => {
      void checkConnectivity()
    }, 6000)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
      if (timerRef.current) clearInterval(timerRef.current)
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current)
    }
  }, [active, attemptId, handleOffline, handleOnline, checkConnectivity])

  return { isOffline, offlineSecondsLeft, networkViolations }
}
