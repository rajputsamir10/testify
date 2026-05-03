import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const touchPoints = navigator.maxTouchPoints || 0
  return /android|iphone|ipad|ipod|mobile/i.test(ua) || touchPoints > 1
}

/**
 * Samples a video frame onto a canvas and returns the average pixel brightness (0-255).
 * If the student is absent/blocked, brightness drops significantly.
 */
function getFrameBrightness(video, canvas) {
  try {
    if (!video || video.readyState < 2 || video.videoWidth === 0) return null
    const ctx = canvas.getContext('2d')
    const w = 80
    const h = 60
    canvas.width = w
    canvas.height = h
    ctx.drawImage(video, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h).data
    let sum = 0
    const total = data.length / 4
    for (let i = 0; i < data.length; i += 4) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3
    }
    return sum / total
  } catch {
    return null
  }
}

/**
 * Uses the browser's built-in FaceDetector API (Chrome/Edge) to detect faces.
 * Returns true if at least one face is found, false if not, null if unsupported.
 */
async function detectFaceNative(video) {
  if (!('FaceDetector' in window)) return null
  try {
    const fd = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 })
    const faces = await fd.detect(video)
    return faces.length > 0
  } catch {
    return null
  }
}

/**
 * Uses MediaPipe's window.FaceDetection if loaded from CDN.
 * Returns null if not available.
 */
function isMediaPipeAvailable() {
  return typeof window.FaceDetection === 'function'
}

function useWebcamProctoring(attemptId, onAutoSubmit, active = true) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const canvasRef = useRef(null)
  const detectorRef = useRef(null)
  const intervalRef = useRef(null)
  const noFaceCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)
  const onAutoSubmitRef = useRef(onAutoSubmit)
  // Track baseline brightness on startup to handle dark-room false positives
  const baselineBrightnessRef = useRef(null)
  const useNativeDetectorRef = useRef(false)
  const useMediaPipeRef = useRef(false)
  const pauseUntilRef = useRef(0)

  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])

  useEffect(() => {
    if (!active || !attemptId) return

    mountedRef.current = true
    canvasRef.current = document.createElement('canvas')

    const postViolation = async (source = 'no_face') => {
      if (processingRef.current) return
      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId)
        if (!mountedRef.current) return

        const nextCount = Number(data?.violation_count || 0)
        setViolationCount(nextCount)

        if (data?.auto_submitted) {
          toast.error(`Exam auto-submitted after ${nextCount} proctoring violations.`, {
            autoClose: false,
            closeOnClick: false,
          })
          onAutoSubmitRef.current?.('camera_violation')
          return
        }

        if (source === 'no_face') {
          toast.warning(
            `⚠️ Face not detected. Stay in camera view. Violations: ${nextCount}/2.`,
            { autoClose: 6000 },
          )
        } else if (source === 'camera_denied') {
          toast.error(
            `Camera access denied. Violation ${nextCount}/2 recorded.`,
            { autoClose: false, closeOnClick: false },
          )
        }
      } catch {
        if (mountedRef.current) {
          toast.error('Unable to register proctoring violation.')
        }
      } finally {
        processingRef.current = false
      }
    }

    /**
     * Multi-strategy face detection.
     * Strategy 1: Browser native FaceDetector API (Chrome/Edge 88+)
     * Strategy 2: MediaPipe from CDN (if loaded)
     * Strategy 3: Brightness delta — if frame is significantly darker than baseline, assume no face
     */
    const runDetection = async () => {
      if (isDetectingRef.current) return
      if (pauseUntilRef.current && Date.now() < pauseUntilRef.current) return
      const video = videoRef.current
      if (!video || video.readyState < 2) return

      isDetectingRef.current = true
      let faceFound = null

      try {
        // Strategy 1: Native browser FaceDetector
        if (useNativeDetectorRef.current) {
          faceFound = await detectFaceNative(video)
        }

        // Strategy 2: MediaPipe if native not available
        if (faceFound === null && useMediaPipeRef.current && detectorRef.current) {
          // MediaPipe is async via onResults callback, handled separately
          try {
            await detectorRef.current.send({ image: video })
          } catch (error) {
            if (isMobileDevice()) {
              pauseUntilRef.current = Date.now() + 30000
              toast.warning('Camera sync paused due to low memory.', { autoClose: 4000 })
            }
          }
          isDetectingRef.current = false
          return // Result handled in onResults callback
        }

        // Strategy 3: Brightness-based fallback
        if (faceFound === null && canvasRef.current) {
          const brightness = getFrameBrightness(video, canvasRef.current)
          if (brightness !== null) {
            if (baselineBrightnessRef.current === null) {
              baselineBrightnessRef.current = brightness
              faceFound = true // Assume face on first frame
            } else {
              // Flag if brightness drops > 40% from baseline (person moved away/blocked cam)
              const drop = baselineBrightnessRef.current - brightness
              const dropPct = drop / (baselineBrightnessRef.current || 1)
              faceFound = dropPct < 0.40
            }
          }
        }

        if (faceFound === null) {
          // Cannot determine — don't punish student
          isDetectingRef.current = false
          return
        }

        if (!faceFound) {
          noFaceCountRef.current += 1
          console.warn(`[Proctoring] No face detected. Count: ${noFaceCountRef.current}/2`)
          if (noFaceCountRef.current >= 2) {
            noFaceCountRef.current = 0
            void postViolation('no_face')
          }
        } else {
          noFaceCountRef.current = 0
        }
      } catch {
        // Detection failure on single frame is non-fatal
      } finally {
        isDetectingRef.current = false
      }
    }

    const initialize = async () => {
      await new Promise(r => setTimeout(r, 500))

      try {
        const isMobile = isMobileDevice()
        const videoConstraints = isMobile
          ? { width: 320, height: 240, facingMode: 'user' }
          : true
        const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints })
        if (!mountedRef.current) {
          stream.getTracks().forEach(t => t.stop())
          return
        }

        streamRef.current = stream

        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
        Object.assign(video.style, {
          position: 'fixed',
          top: '-1px',
          left: '-1px',
          width: '1px',
          height: '1px',
          opacity: '0',
          pointerEvents: 'none',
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

        // Determine best detection strategy
        const nativeFace = await detectFaceNative(video)
        if (nativeFace !== null) {
          useNativeDetectorRef.current = true
          console.log('[Proctoring] Using native FaceDetector API')
        } else if (isMediaPipeAvailable()) {
          useMediaPipeRef.current = true
          console.log('[Proctoring] Using MediaPipe FaceDetection')

          const detector = new window.FaceDetection({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`,
          })
          detector.setOptions({ modelSelection: 0, minDetectionConfidence: 0.5 })
          detector.onResults((results) => {
            if (!mountedRef.current) return
            try {
              const found = Array.isArray(results?.detections) && results.detections.length > 0
              if (!found) {
                noFaceCountRef.current += 1
                if (noFaceCountRef.current >= 2) {
                  noFaceCountRef.current = 0
                  void postViolation('no_face')
                }
              } else {
                noFaceCountRef.current = 0
              }
            } catch (error) {
              if (isMobileDevice()) {
                pauseUntilRef.current = Date.now() + 30000
                toast.warning('Camera sync paused due to low memory.', { autoClose: 4000 })
              }
            } finally {
              isDetectingRef.current = false
            }
          })
          detectorRef.current = detector
        } else {
          console.log('[Proctoring] Using brightness-based fallback detection')
          // Take baseline brightness reading after 1s
          setTimeout(() => {
            if (canvasRef.current && videoRef.current) {
              baselineBrightnessRef.current = getFrameBrightness(videoRef.current, canvasRef.current)
              console.log(`[Proctoring] Baseline brightness: ${baselineBrightnessRef.current}`)
            }
          }, 1000)
        }

        const detectionIntervalMs = isMobile ? 15000 : 4000
        intervalRef.current = window.setInterval(() => {
          void runDetection()
        }, detectionIntervalMs)

      } catch (err) {
        if (!mountedRef.current) return
        console.error('[Proctoring] Camera Start Error:', err)
        setCameraStatus('denied')
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          void postViolation('camera_denied')
        } else {
          toast.warning('Camera initialization failed. Please refresh the page.')
        }
      }
    }

    void initialize()

    return () => {
      mountedRef.current = false

      if (intervalRef.current) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }

      if (detectorRef.current) {
        try { detectorRef.current.close() } catch { /* ignore */ }
        detectorRef.current = null
      }

      if (streamRef.current) {
        try { streamRef.current.getTracks().forEach(t => t.stop()) } catch { /* ignore */ }
        streamRef.current = null
      }

      if (videoRef.current) {
        try {
          if (videoRef.current.parentNode) videoRef.current.parentNode.removeChild(videoRef.current)
          videoRef.current.srcObject = null
        } catch { /* ignore */ }
        videoRef.current = null
      }

      if (canvasRef.current) {
        canvasRef.current = null
      }
    }
  }, [attemptId, active])

  return { cameraStatus, violationCount }
}

export default useWebcamProctoring
