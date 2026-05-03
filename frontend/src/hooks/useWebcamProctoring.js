import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

// Dynamically load face-api.js + TinyFaceDetector model weights
async function loadFaceAPI() {
  // Already loaded
  if (window.faceapi?.nets?.tinyFaceDetector?.isLoaded) return true

  // Load the library if not present
  if (!window.faceapi) {
    await new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-faceapi]')
      if (existing) { resolve(); return }
      const s = document.createElement('script')
      s.setAttribute('data-faceapi', '1')
      s.src = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js'
      s.onload = resolve
      s.onerror = reject
      document.head.appendChild(s)
    })
  }

  if (!window.faceapi) return false

  // Load TinyFaceDetector model weights (~190 KB — smallest reliable model)
  try {
    await window.faceapi.nets.tinyFaceDetector.loadFromUri(
      'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights'
    )
    return true
  } catch (e) {
    console.warn('[Proctoring] face-api.js model load failed:', e)
    return false
  }
}

function useWebcamProctoring(attemptId, onAutoSubmit, active = true) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const intervalRef = useRef(null)
  const noFaceCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)
  const readyRef = useRef(false) // face-api loaded & model ready
  const onAutoSubmitRef = useRef(onAutoSubmit)

  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])

  useEffect(() => {
    if (!active || !attemptId) return
    mountedRef.current = true

    // ── Violation reporter ──────────────────────────────────────────────
    const postViolation = async (source = 'no_face') => {
      if (processingRef.current) return
      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId)
        if (!mountedRef.current) return
        const count = Number(data?.violation_count || 0)
        setViolationCount(count)
        if (data?.auto_submitted) {
          toast.error(`Exam auto-submitted after ${count} proctoring violations.`, { autoClose: false, closeOnClick: false })
          onAutoSubmitRef.current?.('camera_violation')
          return
        }
        if (source === 'no_face') {
          toast.warning(`⚠️ Face not detected! Stay in camera view. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'camera_denied') {
          toast.error(`Camera access denied. Violation ${count}/2 recorded.`, { autoClose: false, closeOnClick: false })
        }
      } catch {
        if (mountedRef.current) toast.error('Unable to register proctoring violation.')
      } finally {
        processingRef.current = false
      }
    }

    // ── Detection tick (runs every 3s) ──────────────────────────────────
    const runDetection = async () => {
      if (isDetectingRef.current || !readyRef.current) return
      const video = videoRef.current
      if (!video || video.readyState < 2 || video.paused) return

      isDetectingRef.current = true
      try {
        const detections = await window.faceapi.detectAllFaces(
          video,
          new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
        )
        if (!mountedRef.current) return

        const faceFound = detections.length > 0
        if (faceFound) {
          noFaceCountRef.current = 0
        } else {
          noFaceCountRef.current += 1
          console.warn(`[Proctoring] No face. Count: ${noFaceCountRef.current}/2`)
          if (noFaceCountRef.current >= 2) {
            noFaceCountRef.current = 0
            void postViolation('no_face')
          }
        }
      } catch (e) {
        console.warn('[Proctoring] Detection frame error:', e)
      } finally {
        isDetectingRef.current = false
      }
    }

    // ── Camera + model init ─────────────────────────────────────────────
    const initialize = async () => {
      await new Promise((r) => setTimeout(r, 500))

      try {
        // facingMode: 'user' = front-facing camera on mobile (selfie cam)
        // Falls back to any camera if front cam is unavailable
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'user' } }
        })
        if (!mountedRef.current) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream

        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
        Object.assign(video.style, {
          position: 'fixed', top: '-1px', left: '-1px',
          width: '160px', height: '120px', // needs real size for detection
          opacity: '0', pointerEvents: 'none',
        })
        document.body.appendChild(video)
        videoRef.current = video

        await new Promise((resolve, reject) => {
          video.oncanplay = resolve
          video.onerror = reject
          if (video.readyState >= 2) resolve()
        })
        if (!mountedRef.current) return
        setCameraStatus('active')

        // Load face-api.js and model
        const apiReady = await loadFaceAPI()
        if (!mountedRef.current) return

        if (!apiReady) {
          console.error('[Proctoring] face-api.js failed to load.')
          toast.error('Camera proctoring failed to initialize. Please check your internet connection and refresh.', { autoClose: false })
          return
        }

        readyRef.current = true
        console.log('[Proctoring] face-api.js ready. Detection starting.')

        // Run detection every 3 seconds (warning after 2 misses = ~6s out of frame)
        intervalRef.current = window.setInterval(() => void runDetection(), 3000)

      } catch (err) {
        if (!mountedRef.current) return
        console.error('[Proctoring] Camera Start Error:', err)
        setCameraStatus('denied')
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          void postViolation('camera_denied')
        } else {
          toast.warning('Camera initialization failed. Please allow camera access and refresh.')
        }
      }
    }

    void initialize()

    return () => {
      mountedRef.current = false
      readyRef.current = false
      if (intervalRef.current) { window.clearInterval(intervalRef.current); intervalRef.current = null }
      if (streamRef.current) { try { streamRef.current.getTracks().forEach((t) => t.stop()) } catch { /**/ } streamRef.current = null }
      if (videoRef.current) {
        try { if (videoRef.current.parentNode) videoRef.current.parentNode.removeChild(videoRef.current); videoRef.current.srcObject = null } catch { /**/ }
        videoRef.current = null
      }
    }
  }, [attemptId, active])

  return { cameraStatus, violationCount }
}

export default useWebcamProctoring
