import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import * as faceapi from 'face-api.js'
import { studentAPI } from '../api/studentAPI'

// Model weights are served from the app's own /models/ folder (public/models/)
// This avoids all CDN dependencies and network failures at exam time.
const MODEL_URL = '/models'

let faceModelLoaded = false
let faceModelLoading = false
let faceModelCallbacks = []

let objectDetector = null
let objectDetectorLoading = false
let objectDetectorCallbacks = []

async function ensureFaceModelLoaded() {
  if (faceModelLoaded) return true
  if (faceModelLoading) {
    return new Promise((resolve) => faceModelCallbacks.push(resolve))
  }
  faceModelLoading = true
  try {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL)
    faceModelLoaded = true
    faceModelCallbacks.forEach((cb) => cb(true))
    faceModelCallbacks = []
    console.log('[Proctoring] TinyFaceDetector model loaded from /models/')
    return true
  } catch (e) {
    console.error('[Proctoring] Face model load error:', e)
    faceModelCallbacks.forEach((cb) => cb(false))
    faceModelCallbacks = []
    faceModelLoading = false
    return false
  }
}

async function ensureObjectDetectorLoaded() {
  if (objectDetector) return objectDetector
  if (objectDetectorLoading) {
    return new Promise((resolve) => objectDetectorCallbacks.push(resolve))
  }
  objectDetectorLoading = true
  try {
    await import('@tensorflow/tfjs')
    const cocoSsd = await import('@tensorflow-models/coco-ssd')
    objectDetector = await cocoSsd.load({
      base: 'lite_mobilenet_v2',
      modelUrl: '/models/coco-ssd/model.json',
    })
    console.log('[Proctoring] COCO-SSD Object Detector loaded locally from /models/coco-ssd/')
    objectDetectorCallbacks.forEach((cb) => cb(objectDetector))
    objectDetectorCallbacks = []
    return objectDetector
  } catch (e) {
    console.error('[Proctoring] COCO-SSD Object Detector load error:', e)
    objectDetectorCallbacks.forEach((cb) => cb(null))
    objectDetectorCallbacks = []
    objectDetectorLoading = false
    return null
  }
}

function useWebcamProctoring(attemptId, onAutoSubmit, active = true) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)
  const [previewStream, setPreviewStream] = useState(null)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const intervalRef = useRef(null)
  const noFaceCountRef = useRef(0)
  const multiFaceCountRef = useRef(0)
  const phoneCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)
  const readyRef = useRef(false)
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
        let reason = 'face_not_visible'
        if (source === 'multiple_faces') {
          reason = 'multiple_faces_detected'
        } else if (source === 'cell_phone') {
          reason = 'cell_phone_detected'
        } else if (source === 'camera_offline') {
          reason = 'camera_offline'
        }

        const { data } = await studentAPI.recordViolation(attemptId, { reason })
        if (!mountedRef.current) return
        const count = Number(data?.violation_count || 0)
        setViolationCount(count)

        if (data?.auto_submitted) {
          toast.error(`Exam auto-submitted after ${count} proctoring violations.`, { autoClose: false, closeOnClick: false })
          onAutoSubmitRef.current?.('camera_violation')
          return
        }

        if (source === 'cell_phone') {
          toast.warning(`⚠️ Unauthorized mobile phone detected! Remove all secondary electronic devices. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'no_face') {
          toast.warning(`⚠️ Face not detected! Stay in camera view. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'multiple_faces') {
          toast.warning(`⚠️ Multiple faces detected! Only the candidate may be in camera view. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'camera_denied') {
          toast.error(`Camera access denied. Violation ${count}/2 recorded.`, { autoClose: false, closeOnClick: false })
        }
      } catch {
        if (mountedRef.current) toast.error('Unable to register proctoring violation.')
      } finally {
        processingRef.current = false
      }
    }

    // ── Detection tick (every 3s) ───────────────────────────────────────
    const runDetection = async () => {
      if (isDetectingRef.current || !readyRef.current) return
      const video = videoRef.current
      if (!video || video.readyState < 2 || video.paused) return

      isDetectingRef.current = true
      try {
        const [detections, objectPredictions] = await Promise.all([
          faceapi.detectAllFaces(
            video,
            new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.35 })
          ).catch(() => []),
          objectDetector ? objectDetector.detect(video, 10, 0.40).catch(() => []) : Promise.resolve([])
        ])
        if (!mountedRef.current) return

        // 1. Mobile Phone Detection Check
        const phone = Array.isArray(objectPredictions)
          ? objectPredictions.find((p) => p.class === 'cell phone' && p.score >= 0.45)
          : null

        if (phone) {
          phoneCountRef.current += 1
          console.warn(`[Proctoring] Mobile phone detected! Score: ${phone.score}. Count: ${phoneCountRef.current}/2`)
          if (phoneCountRef.current >= 2) {
            phoneCountRef.current = 0
            void postViolation('cell_phone')
          }
        } else {
          phoneCountRef.current = 0
        }

        // 2. Face Count Check
        if (!detections || detections.length === 0) {
          multiFaceCountRef.current = 0
          noFaceCountRef.current += 1
          console.warn(`[Proctoring] No face. Count: ${noFaceCountRef.current}/2`)
          if (noFaceCountRef.current >= 2) {
            noFaceCountRef.current = 0
            void postViolation('no_face')
          }
        } else if (detections.length > 1) {
          noFaceCountRef.current = 0
          multiFaceCountRef.current += 1
          console.warn(`[Proctoring] Multiple faces detected (${detections.length}). Count: ${multiFaceCountRef.current}/2`)
          if (multiFaceCountRef.current >= 2) {
            multiFaceCountRef.current = 0
            void postViolation('multiple_faces')
          }
        } else {
          noFaceCountRef.current = 0
          multiFaceCountRef.current = 0
        }
      } catch (e) {
        console.warn('[Proctoring] Detection frame error:', e)
      } finally {
        isDetectingRef.current = false
      }
    }

    // ── Camera + model init ─────────────────────────────────────────────
    const initialize = async () => {
      // Wait longer on re-entry — browser needs time to fully release
      // the previous camera track before the hardware can be re-acquired.
      await new Promise((r) => setTimeout(r, 1200))
      if (!mountedRef.current) return

      try {
        // Front-facing camera (selfie cam on mobile)
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 640 },
            height: { ideal: 480 },
          }
        })
        if (!mountedRef.current) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream

        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
        // 320x240 at low opacity — keeps the video rendered for ML detection
        video.width = 320
        video.height = 240
        Object.assign(video.style, {
          position: 'fixed', top: '-1px', left: '-1px',
          width: '320px', height: '240px',
          opacity: '0.01', pointerEvents: 'none',
        })
        document.body.appendChild(video)
        videoRef.current = video

        await new Promise((resolve, reject) => {
          video.oncanplay = resolve
          video.onerror = reject
          if (video.readyState >= 2) resolve()
        })
        await video.play().catch(() => {})
        if (!mountedRef.current) return

        // Extra frame settle — ensures the camera hardware has produced
        // real pixel data (not a black frame) before we show the preview.
        await new Promise((r) => setTimeout(r, 300))
        if (!mountedRef.current) return

        setCameraStatus('active')
        setPreviewStream(stream)

        // Load models from self-hosted /models/ (no CDN dependency)
        const [faceReady, objReady] = await Promise.all([
          ensureFaceModelLoaded(),
          ensureObjectDetectorLoaded()
        ])
        if (!mountedRef.current) return

        if (!faceReady && !objReady) {
          console.warn('[Proctoring] Models failed to load. Camera on, ML checks disabled.')
          toast.warning('Proctoring models unavailable. Camera is on but AI checks are disabled.', { autoClose: 8000 })
          return
        }

        readyRef.current = true
        // Run detection every 3 seconds (2 misses = ~6s before warning)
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
      setPreviewStream(null)
      if (videoRef.current) {
        try {
          if (videoRef.current.parentNode) videoRef.current.parentNode.removeChild(videoRef.current)
          videoRef.current.srcObject = null
        } catch { /**/ }
        videoRef.current = null
      }
    }
  }, [attemptId, active])

  return { cameraStatus, violationCount, previewStream }
}

export default useWebcamProctoring
