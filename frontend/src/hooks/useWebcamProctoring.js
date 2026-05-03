import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

function useWebcamProctoring(attemptId, onAutoSubmit, active = true) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const detectorRef = useRef(null)       // MediaPipe detector
  const nativeFDRef = useRef(null)       // Native FaceDetector instance
  const intervalRef = useRef(null)
  const noFaceCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)
  const methodRef = useRef('none')       // 'mediapipe' | 'native' | 'none'
  const onAutoSubmitRef = useRef(onAutoSubmit)

  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])

  useEffect(() => {
    if (!active || !attemptId) return
    mountedRef.current = true

    // ── Violation reporter ──────────────────────────────────────────────────
    const postViolation = async (source = 'no_face') => {
      if (processingRef.current) return
      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId)
        if (!mountedRef.current) return
        const count = Number(data?.violation_count || 0)
        setViolationCount(count)
        if (data?.auto_submitted) {
          toast.error(`Exam auto-submitted after ${count} proctoring violations.`, { autoClose: false })
          onAutoSubmitRef.current?.('camera_violation')
          return
        }
        if (source === 'no_face') {
          toast.warning(`⚠️ Face not detected. Stay in camera view. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'camera_denied') {
          toast.error(`Camera access denied. Violation ${count}/2 recorded.`, { autoClose: false })
        }
      } catch {
        if (mountedRef.current) toast.error('Unable to register proctoring violation.')
      } finally {
        processingRef.current = false
      }
    }

    const onFaceFound = () => { noFaceCountRef.current = 0 }
    const onNoFace = () => {
      noFaceCountRef.current += 1
      console.warn(`[Proctoring] No face detected. Count: ${noFaceCountRef.current}/2`)
      if (noFaceCountRef.current >= 2) {
        noFaceCountRef.current = 0
        void postViolation('no_face')
      }
    }

    // ── Strategy 1: MediaPipe (CDN) ─────────────────────────────────────────
    const initMediaPipe = async (video) => {
      if (typeof window.FaceDetection !== 'function') return false
      try {
        const detector = new window.FaceDetection({
          locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${f}`,
        })
        detector.setOptions({ model: 'short', minDetectionConfidence: 0.5 })
        detector.onResults((results) => {
          if (!mountedRef.current) return
          isDetectingRef.current = false
          const found = Array.isArray(results?.detections) && results.detections.length > 0
          found ? onFaceFound() : onNoFace()
        })
        // initialize() waits for WASM to fully load — critical fix
        await detector.initialize()
        detectorRef.current = detector
        methodRef.current = 'mediapipe'
        console.log('[Proctoring] MediaPipe ready')
        return true
      } catch (e) {
        console.warn('[Proctoring] MediaPipe init failed:', e)
        return false
      }
    }

    // ── Strategy 2: Native browser FaceDetector (Chrome/Edge) ──────────────
    const initNative = () => {
      if (!('FaceDetector' in window)) return false
      try {
        nativeFDRef.current = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 })
        methodRef.current = 'native'
        console.log('[Proctoring] Native FaceDetector ready')
        return true
      } catch {
        return false
      }
    }

    // ── Detection tick ──────────────────────────────────────────────────────
    const runDetection = async () => {
      if (isDetectingRef.current) return
      const video = videoRef.current
      if (!video || video.readyState < 2) return
      isDetectingRef.current = true

      try {
        if (methodRef.current === 'mediapipe' && detectorRef.current) {
          // result handled in onResults callback (resets isDetectingRef there)
          await detectorRef.current.send({ image: video })
          return
        }
        if (methodRef.current === 'native' && nativeFDRef.current) {
          const faces = await nativeFDRef.current.detect(video)
          faces.length > 0 ? onFaceFound() : onNoFace()
        }
      } catch {
        // single-frame failure is non-fatal
      } finally {
        if (methodRef.current !== 'mediapipe') {
          isDetectingRef.current = false
        }
      }
    }

    // ── Camera + detector init ──────────────────────────────────────────────
    const initialize = async () => {
      await new Promise((r) => setTimeout(r, 500))
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (!mountedRef.current) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream

        const video = document.createElement('video')
        video.autoplay = true; video.muted = true; video.playsInline = true
        video.srcObject = stream
        Object.assign(video.style, { position: 'fixed', top: '-1px', left: '-1px', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none' })
        document.body.appendChild(video)
        videoRef.current = video

        await new Promise((resolve, reject) => {
          video.oncanplay = resolve; video.onerror = reject
          if (video.readyState >= 2) resolve()
        })
        if (!mountedRef.current) return
        setCameraStatus('active')

        // Try detection strategies in order
        const mpOk = await initMediaPipe(video)
        if (!mpOk) {
          const nativeOk = initNative()
          if (!nativeOk) {
            console.warn('[Proctoring] No detection method available.')
            toast.warning('Face detection unavailable. Use Chrome or Edge for camera proctoring.', { autoClose: 8000 })
          }
        }

        // Start detection interval (3s cadence, violation after 2 misses = 6s)
        intervalRef.current = window.setInterval(() => void runDetection(), 3000)
      } catch (err) {
        if (!mountedRef.current) return
        setCameraStatus('denied')
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          void postViolation('camera_denied')
        } else {
          toast.warning('Camera initialization failed. Please refresh.')
        }
      }
    }

    void initialize()

    return () => {
      mountedRef.current = false
      if (intervalRef.current) { window.clearInterval(intervalRef.current); intervalRef.current = null }
      if (detectorRef.current) { try { detectorRef.current.close() } catch { /**/ } detectorRef.current = null }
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
