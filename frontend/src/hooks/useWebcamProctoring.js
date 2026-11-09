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

function useWebcamProctoring(attemptId, onAutoSubmit, active = true, currentQuestion = 1) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)
  const [previewStream, setPreviewStream] = useState(null)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const intervalRef = useRef(null)
  const heartbeatIntervalRef = useRef(null)
  const audioIntervalRef = useRef(null)
  const audioCtxRef = useRef(null)
  const peerConnectionRef = useRef(null)
  const lastProcessedOfferRef = useRef('')

  const noFaceCountRef = useRef(0)
  const multiFaceCountRef = useRef(0)
  const phoneCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const isHeartbeatSendingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)
  const readyRef = useRef(false)
  const cameraLiveRef = useRef(false)
  const onAutoSubmitRef = useRef(onAutoSubmit)
  const currentQuestionRef = useRef(currentQuestion)

  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])
  useEffect(() => { currentQuestionRef.current = currentQuestion }, [currentQuestion])

  // Helper to extract clean JPEG data URL from video element
  const captureFrame = (quality = 0.4, width = 320, height = 240) => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return null
    try {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, width, height)
      return canvas.toDataURL('image/jpeg', quality)
    } catch {
      return null
    }
  }

  useEffect(() => {
    if (!active || !attemptId) return
    mountedRef.current = true

    // Detect if client is genuine Testify OS
    const isTestifyOS = typeof window !== 'undefined' && (
      (navigator?.userAgent && navigator.userAgent.includes('TestifyOS')) ||
      Boolean(window.__TESTIFY_OS__)
    )

    // ── Violation reporter with HD Snapshot Evidence ────────────────────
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
        } else if (source === 'noise_or_speech') {
          reason = 'excessive_noise_or_speech'
        }

        // Capture high-resolution photo evidence at this exact second
        const evidenceSnapshot = captureFrame(0.65, 640, 480)

        const { data } = await studentAPI.recordViolation(attemptId, {
          reason,
          image_snapshot: evidenceSnapshot,
        })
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
        } else if (source === 'noise_or_speech') {
          toast.warning(`⚠️ Excessive speech or noise detected! Please maintain absolute silence. Violations: ${count}/2.`, { autoClose: 6000 })
        } else if (source === 'camera_denied') {
          toast.error(`Camera access denied. Violation ${count}/2 recorded.`, { autoClose: false, closeOnClick: false })
        }
      } catch {
        if (mountedRef.current) toast.error('Unable to register proctoring violation.')
      } finally {
        processingRef.current = false
      }
    }

    // ── Live Heartbeat & Frame Streaming (every 2.5s) ───────────────────
    const sendLiveHeartbeat = async () => {
      if (isHeartbeatSendingRef.current || !cameraLiveRef.current || !mountedRef.current) return
      isHeartbeatSendingRef.current = true
      try {
        const frameData = captureFrame(0.35, 320, 240)
        const { data } = await studentAPI.sendHeartbeat(attemptId, {
          frame_data: frameData,
          current_question_index: currentQuestionRef.current,
          client_type: isTestifyOS ? 'Testify OS Kiosk' : 'Web Browser',
        })
        if (!mountedRef.current) return

        // 1. Teacher Warning Banner
        if (data?.teacher_warning) {
          toast.error(`⚠️ INVIGILATOR NOTICE: ${data.teacher_warning}`, {
            autoClose: 14000,
            closeOnClick: true,
          })
        }

        // 2. Teacher Terminated Auto-Submit
        if (data?.is_auto_submitted || data?.status === 'submitted') {
          toast.error('Exam terminated by invigilator or automated security policy.', {
            autoClose: false,
            closeOnClick: false,
          })
          onAutoSubmitRef.current?.('teacher_terminated')
          return
        }

        // 3. WebRTC Peer Connection (Live streaming to Teacher)
        const signaling = data?.webrtc_signaling || {}
        if (signaling.teacher_offer && signaling.teacher_offer !== lastProcessedOfferRef.current) {
          lastProcessedOfferRef.current = signaling.teacher_offer
          try {
            if (peerConnectionRef.current) {
              peerConnectionRef.current.close()
            }
            const pc = new RTCPeerConnection({
              iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
            })
            peerConnectionRef.current = pc

            if (streamRef.current) {
              streamRef.current.getTracks().forEach((track) => pc.addTrack(track, streamRef.current))
            }

            pc.onicecandidate = (event) => {
              if (event.candidate) {
                void studentAPI.sendWebRTCSignal(attemptId, {
                  student_ice: event.candidate,
                }).catch(() => {})
              }
            }

            await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(signaling.teacher_offer)))
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)

            await studentAPI.sendWebRTCSignal(attemptId, {
              student_answer: JSON.stringify(answer),
            })
          } catch (webrtcErr) {
            console.warn('[Proctoring] WebRTC answer error:', webrtcErr)
          }
        }
      } catch (err) {
        // Silent catch for transient network blips
      } finally {
        isHeartbeatSendingRef.current = false
      }
    }

    // ── Continuous AI Detection tick (every 3s) ─────────────────────────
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
      await new Promise((r) => setTimeout(r, 1200))
      if (!mountedRef.current) return

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: true, // Audio enabled for WebRTC listen-in
        })
        if (!mountedRef.current) { stream.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = stream

        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.srcObject = stream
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

        await new Promise((r) => setTimeout(r, 300))
        if (!mountedRef.current) return

        setCameraStatus('active')
        setPreviewStream(stream)
        cameraLiveRef.current = true

        // ── 1. INSTANT LIVE STREAMING TO TEACHER (Zero Delay) ─────────────
        // Send initial frame immediately without waiting for heavy ML models
        void sendLiveHeartbeat()

        // Continuous heartbeat & frame stream every 2.5 seconds
        heartbeatIntervalRef.current = window.setInterval(() => void sendLiveHeartbeat(), 2500)

        // ── Audio / Whisper & Noise Monitoring ───────────────────────
        let loudNoiseConsecutiveCount = 0
        try {
          const audioTracks = stream.getAudioTracks()
          if (audioTracks.length > 0) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext
            if (AudioContextClass) {
              const audioCtx = new AudioContextClass()
              audioCtxRef.current = audioCtx
              const analyser = audioCtx.createAnalyser()
              analyser.fftSize = 256
              analyser.smoothingTimeConstant = 0.5
              const audioSource = audioCtx.createMediaStreamSource(stream)
              audioSource.connect(analyser)

              const bufferLength = analyser.frequencyBinCount
              const dataArray = new Uint8Array(bufferLength)

              audioIntervalRef.current = window.setInterval(() => {
                if (!mountedRef.current || !readyRef.current) return
                analyser.getByteFrequencyData(dataArray)

                let sum = 0
                const speechBins = Math.min(bufferLength, 50)
                for (let i = 3; i < speechBins; i++) {
                  sum += dataArray[i]
                }
                const avgSpeechVolume = sum / (speechBins - 3)

                if (avgSpeechVolume > 72) {
                  loudNoiseConsecutiveCount++
                  if (loudNoiseConsecutiveCount >= 3) {
                    loudNoiseConsecutiveCount = 0
                    void postViolation('noise_or_speech')
                  }
                } else {
                  loudNoiseConsecutiveCount = Math.max(0, loudNoiseConsecutiveCount - 1)
                }
              }, 1000)
            }
          }
        } catch (audioErr) {
          console.warn('[Proctoring] Audio analysis init skipped:', audioErr)
        }

        // ── 2. BACKGROUND AI MODELS INITIALIZATION ───────────────────────
        // Load TensorFlow & TinyFaceDetector asynchronously in background
        Promise.all([
          ensureFaceModelLoaded(),
          ensureObjectDetectorLoaded()
        ]).then(([faceReady, objReady]) => {
          if (!mountedRef.current) return

          if (!faceReady && !objReady) {
            console.warn('[Proctoring] Models failed to load. Camera on, ML checks disabled.')
            toast.warning('Proctoring models unavailable. Camera is on but AI checks are disabled.', { autoClose: 8000 })
          }

          readyRef.current = true

          // AI Detection tick starts only once models are parsed
          intervalRef.current = window.setInterval(() => void runDetection(), 3000)
        }).catch((modelErr) => {
          console.warn('[Proctoring] ML models initialization error:', modelErr)
        })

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
      cameraLiveRef.current = false
      if (intervalRef.current) { window.clearInterval(intervalRef.current); intervalRef.current = null }
      if (heartbeatIntervalRef.current) { window.clearInterval(heartbeatIntervalRef.current); heartbeatIntervalRef.current = null }
      if (audioIntervalRef.current) { window.clearInterval(audioIntervalRef.current); audioIntervalRef.current = null }
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close() } catch {}
        audioCtxRef.current = null
      }
      if (peerConnectionRef.current) {
        try { peerConnectionRef.current.close() } catch {}
        peerConnectionRef.current = null
      }
      if (streamRef.current) { try { streamRef.current.getTracks().forEach((t) => t.stop()) } catch {} streamRef.current = null }
      setPreviewStream(null)
      if (videoRef.current) {
        try {
          if (videoRef.current.parentNode) videoRef.current.parentNode.removeChild(videoRef.current)
          videoRef.current.srcObject = null
        } catch {}
        videoRef.current = null
      }
    }
  }, [attemptId, active])

  return { cameraStatus, violationCount, previewStream }
}

export default useWebcamProctoring
