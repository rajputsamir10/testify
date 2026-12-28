import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import * as faceapi from 'face-api.js'
import { studentAPI } from '../api/studentAPI'

// Model weights are served from the app's own /models/ folder (public/models/)
const MODEL_URL = '/models'

let faceModelLoaded = false
let faceModelLoading = false
let faceModelCallbacks = []

let tfModule = null
let objectDetector = null
let objectDetectorLoading = false
let objectDetectorCallbacks = []

async function ensureFaceBackend() {
  try {
    const faceTf = faceapi.tf
    if (!faceTf) return
    if (typeof faceTf.ready === 'function') {
      try {
        await faceTf.ready()
      } catch {
        // Ignore initial ready failure and fall back to cpu below
      }
    }
    const current = typeof faceTf.getBackend === 'function' ? faceTf.getBackend() : null
    if (!current) {
      try {
        await faceTf.setBackend('webgl')
        await faceTf.ready()
      } catch {
        await faceTf.setBackend('cpu')
        await faceTf.ready()
      }
    }
  } catch (err) {
    console.warn('[Proctoring] Face TF backend fallback to cpu:', err)
    try {
      await faceapi.tf.setBackend('cpu')
      await faceapi.tf.ready()
    } catch {}
  }
}

async function switchFaceBackendToCpu() {
  try {
    if (faceapi.tf && typeof faceapi.tf.setBackend === 'function') {
      if (faceapi.tf.getBackend?.() !== 'cpu') {
        await faceapi.tf.setBackend('cpu')
        await faceapi.tf.ready()
        console.warn('[Proctoring] Switched face detector backend to CPU fallback')
        return true
      }
    }
  } catch (err) {
    console.warn('[Proctoring] Failed switching face backend to CPU:', err)
  }
  return false
}

async function ensureObjectBackend(tf) {
  try {
    try {
      await tf.ready()
    } catch {
      // Fall back to cpu if default webgl initialization fails
    }
    if (!tf.getBackend()) {
      try {
        await tf.setBackend('webgl')
        await tf.ready()
      } catch {
        await tf.setBackend('cpu')
        await tf.ready()
      }
    }
  } catch (err) {
    console.warn('[Proctoring] TFJS backend fallback to cpu:', err)
    try {
      await tf.setBackend('cpu')
      await tf.ready()
    } catch {}
  }
}

async function switchObjectBackendToCpu() {
  try {
    if (tfModule && tfModule.getBackend() !== 'cpu') {
      await tfModule.setBackend('cpu')
      await tfModule.ready()
      console.warn('[Proctoring] Switched object detector backend to CPU fallback')
      return true
    }
  } catch (err) {
    console.warn('[Proctoring] Failed switching TFJS backend to CPU:', err)
  }
  return false
}

async function ensureFaceModelLoaded() {
  if (faceModelLoaded) return true
  if (faceModelLoading) {
    return new Promise((resolve) => faceModelCallbacks.push(resolve))
  }
  faceModelLoading = true
  try {
    await ensureFaceBackend()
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
    tfModule = await import('@tensorflow/tfjs')
    await ensureObjectBackend(tfModule)
    const cocoSsd = await import('@tensorflow-models/coco-ssd')
    try {
      // First attempt loading local cached weights
      objectDetector = await cocoSsd.load({
        base: 'lite_mobilenet_v2',
        modelUrl: '/models/coco-ssd/model.json',
      })
      console.log('[Proctoring] COCO-SSD Object Detector loaded locally from /models/coco-ssd/')
    } catch (localErr) {
      console.warn('[Proctoring] Local coco-ssd model load failed, falling back to CDN:', localErr)
      objectDetector = await cocoSsd.load({
        base: 'lite_mobilenet_v2',
      })
      console.log('[Proctoring] COCO-SSD Object Detector loaded from CDN')
    }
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
  const detectionCanvasRef = useRef(null)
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
  const faceReadyRef = useRef(false)
  const objectReadyRef = useRef(false)
  const cameraLiveRef = useRef(false)
  const onAutoSubmitRef = useRef(onAutoSubmit)
  const currentQuestionRef = useRef(currentQuestion)

  useEffect(() => { onAutoSubmitRef.current = onAutoSubmit }, [onAutoSubmit])
  useEffect(() => { currentQuestionRef.current = currentQuestion }, [currentQuestion])

  // Helper to extract clean JPEG data URL from video element
  const captureFrame = (quality = 0.45, width = 320, height = 240) => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null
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

    // ── Audible Warning Chime ──────────────────────────────────────────
    const playWarningBeep = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return
        const ctx = new AudioCtx()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(440, ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15)
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.35)
        gain.gain.setValueAtTime(0.25, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.35)
      } catch {}
    }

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

        playWarningBeep()

        if (data?.auto_submitted) {
          toast.error(`🚨 Exam auto-submitted after ${count}/2 proctoring violations.`, { autoClose: false, closeOnClick: false })
          onAutoSubmitRef.current?.('camera_violation')
          return
        }

        if (source === 'cell_phone') {
          toast.warning(`⚠️ Unauthorized mobile phone detected! Remove all secondary electronic devices immediately. Violations: ${count}/2.`, { autoClose: 7000 })
        } else if (source === 'no_face') {
          toast.warning(`⚠️ Face not detected! Please look directly into the camera. Violations: ${count}/2.`, { autoClose: 7000 })
        } else if (source === 'multiple_faces') {
          toast.warning(`⚠️ Multiple faces detected! Only the registered candidate may be in view. Violations: ${count}/2.`, { autoClose: 7000 })
        } else if (source === 'noise_or_speech') {
          toast.warning(`⚠️ Excessive speech or noise detected! Please maintain absolute silence. Violations: ${count}/2.`, { autoClose: 7000 })
        } else if (source === 'camera_denied') {
          toast.error(`Camera access denied. Violation ${count}/2 recorded.`, { autoClose: false, closeOnClick: false })
        }
      } catch (err) {
        if (mountedRef.current) {
          console.error('[Proctoring] Failed to register violation:', err)
          toast.error('Unable to register proctoring violation.')
        }
      } finally {
        processingRef.current = false
      }
    }

    // ── Live Heartbeat & Frame Streaming (every 2.5s) ───────────────────
    const sendLiveHeartbeat = async () => {
      if (isHeartbeatSendingRef.current || !cameraLiveRef.current || !mountedRef.current) return
      const video = videoRef.current
      if (video && video.paused) {
        void video.play().catch(() => {})
      }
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

            // Wait briefly for ICE gathering to pack candidates into the SDP
            await new Promise((resolve) => {
              if (pc.iceGatheringState === 'complete') {
                resolve()
              } else {
                const timer = setTimeout(resolve, 800)
                const onGatherChange = () => {
                  if (pc.iceGatheringState === 'complete') {
                    clearTimeout(timer)
                    pc.removeEventListener('icegatheringstatechange', onGatherChange)
                    resolve()
                  }
                }
                pc.addEventListener('icegatheringstatechange', onGatherChange)
              }
            })

            await studentAPI.sendWebRTCSignal(attemptId, {
              student_answer: JSON.stringify(pc.localDescription || answer),
            })
          } catch (webrtcErr) {
            console.warn('[Proctoring] WebRTC answer error:', webrtcErr)
          }
        }
      } catch {
        // Silent catch for transient network blips
      } finally {
        isHeartbeatSendingRef.current = false
      }
    }

    // ── Continuous AI Detection tick (every 1.5s) ───────────────────────
    const runDetection = async () => {
      if (isDetectingRef.current || !mountedRef.current) return
      const video = videoRef.current
      if (!video) return

      // Ensure video is actively playing frames
      if (video.paused) {
        try {
          await video.play()
        } catch {
          return
        }
      }
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return

      // Draw current frame to a dedicated 2D canvas so TFJS/face-api never reads
      // directly from an occluded/negative-z-index <video> texture (critical on Alpine/Testify OS).
      if (!detectionCanvasRef.current) {
        detectionCanvasRef.current = document.createElement('canvas')
      }
      const canvas = detectionCanvasRef.current
      const targetW = 320
      const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW) || 240
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(video, 0, 0, targetW, targetH)

      isDetectingRef.current = true
      try {
        const detectionTasks = []
        const faceOpts = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.30 })

        // 1. Face Detection Task (with automatic WebGL -> CPU runtime fallback)
        if (faceReadyRef.current) {
          detectionTasks.push(
            faceapi.detectAllFaces(canvas, faceOpts).catch(async (err) => {
              console.warn('[Proctoring] Face detection inference error:', err)
              if (await switchFaceBackendToCpu()) {
                try {
                  return await faceapi.detectAllFaces(canvas, faceOpts)
                } catch (retryErr) {
                  console.warn('[Proctoring] Face detection CPU retry error:', retryErr)
                }
              }
              return null
            })
          )
        } else {
          detectionTasks.push(Promise.resolve(null))
        }

        // 2. Object & Mobile Phone Detection Task (with automatic WebGL -> CPU runtime fallback)
        if (objectReadyRef.current && objectDetector) {
          detectionTasks.push(
            objectDetector.detect(canvas, 10, 0.25).catch(async (err) => {
              console.warn('[Proctoring] Object detection inference error:', err)
              if (await switchObjectBackendToCpu()) {
                try {
                  return await objectDetector.detect(canvas, 10, 0.25)
                } catch (retryErr) {
                  console.warn('[Proctoring] Object detection CPU retry error:', retryErr)
                }
              }
              return null
            })
          )
        } else {
          detectionTasks.push(Promise.resolve(null))
        }

        const [detections, objectPredictions] = await Promise.all(detectionTasks)
        if (!mountedRef.current) return

        // ── 1. Check Mobile Phone ─────────────────────────────────────
        if (Array.isArray(objectPredictions)) {
          const phone = objectPredictions.find(
            (p) => (p.class === 'cell phone' || p.class === 'remote' || p.class === 'telephone') && p.score >= 0.30
          )

          if (phone) {
            phoneCountRef.current += 1
            console.warn(`[Proctoring] Unauthorized device detected! (${phone.class}, score: ${phone.score.toFixed(2)}). Count: ${phoneCountRef.current}`)
            // Immediate strike if high confidence or 2 consecutive frames
            if (phone.score >= 0.40 || phoneCountRef.current >= 2) {
              phoneCountRef.current = 0
              void postViolation('cell_phone')
            }
          } else {
            phoneCountRef.current = Math.max(0, phoneCountRef.current - 1)
          }
        }

        // ── 2. Check Candidate Face Presence ──────────────────────────
        if (Array.isArray(detections)) {
          if (detections.length === 0) {
            multiFaceCountRef.current = 0
            noFaceCountRef.current += 1
            console.warn(`[Proctoring] No face visible. Consecutive ticks: ${noFaceCountRef.current}/2`)
            // 2 consecutive ticks (approx 3 seconds out of camera range) triggers violation
            if (noFaceCountRef.current >= 2) {
              noFaceCountRef.current = 0
              void postViolation('no_face')
            }
          } else if (detections.length > 1) {
            noFaceCountRef.current = 0
            multiFaceCountRef.current += 1
            console.warn(`[Proctoring] Multiple faces visible (${detections.length}). Consecutive ticks: ${multiFaceCountRef.current}/2`)
            if (multiFaceCountRef.current >= 2) {
              multiFaceCountRef.current = 0
              void postViolation('multiple_faces')
            }
          } else {
            // Exactly 1 face present — normal candidate state
            noFaceCountRef.current = 0
            multiFaceCountRef.current = 0
          }
        }
      } catch (e) {
        console.warn('[Proctoring] Detection loop error:', e)
      } finally {
        isDetectingRef.current = false
      }
    }

    // ── Camera + model init ─────────────────────────────────────────────
    const initialize = async () => {
      await new Promise((r) => setTimeout(r, 600))
      if (!mountedRef.current) return

      try {
        let stream = null
        try {
          // Attempt camera + microphone
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'user' },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: true,
          })
        } catch {
          // Fallback to video only if microphone is unavailable/blocked
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'user' },
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          })
        }

        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream

        // Dedicated unthrottled hidden video element for AI pipeline
        const video = document.createElement('video')
        video.autoplay = true
        video.muted = true
        video.playsInline = true
        video.setAttribute('playsinline', 'true')
        video.setAttribute('webkit-playsinline', 'true')
        video.srcObject = stream
        video.width = 320
        video.height = 240
        // Positioned behind content with negative z-index so Chrome keeps decoding pipeline active
        Object.assign(video.style, {
          position: 'fixed',
          bottom: '0',
          right: '0',
          width: '160px',
          height: '120px',
          zIndex: '-10',
          pointerEvents: 'none',
        })
        document.body.appendChild(video)
        videoRef.current = video

        await new Promise((resolve) => {
          video.oncanplay = resolve
          if (video.readyState >= 2) resolve()
        })
        await video.play().catch(() => {})
        if (!mountedRef.current) return

        setCameraStatus('active')
        setPreviewStream(stream)
        cameraLiveRef.current = true

        // ── 1. INSTANT LIVE STREAMING TO TEACHER (Zero Delay) ─────────────
        void sendLiveHeartbeat()
        heartbeatIntervalRef.current = window.setInterval(() => void sendLiveHeartbeat(), 2500)

        // ── 2. AUDIO / NOISE MONITORING ─────────────────────────────────
        let loudNoiseConsecutiveCount = 0
        try {
          const audioTracks = stream.getAudioTracks()
          if (audioTracks.length > 0) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext
            if (AudioContextClass) {
              const audioCtx = new AudioContextClass()
              if (audioCtx.state === 'suspended') {
                void audioCtx.resume().catch(() => {})
              }
              audioCtxRef.current = audioCtx
              const analyser = audioCtx.createAnalyser()
              analyser.fftSize = 256
              analyser.smoothingTimeConstant = 0.5
              const audioSource = audioCtx.createMediaStreamSource(stream)
              audioSource.connect(analyser)

              const bufferLength = analyser.frequencyBinCount
              const dataArray = new Uint8Array(bufferLength)

              audioIntervalRef.current = window.setInterval(() => {
                if (!mountedRef.current) return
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

        // ── 3. INDEPENDENT AI MODELS INITIALIZATION ───────────────────────
        // Start detection loop immediately
        intervalRef.current = window.setInterval(() => void runDetection(), 1500)

        // Initialize Face Detector (independent)
        ensureFaceModelLoaded().then((ready) => {
          if (!mountedRef.current) return
          faceReadyRef.current = ready
          if (ready) {
            console.log('[Proctoring] ✅ Face Presence & Multi-Face Detector Active')
          } else {
            console.warn('[Proctoring] ⚠️ Face Detector unavailable')
          }
        })

        // Initialize Object & Phone Detector (independent)
        ensureObjectDetectorLoaded().then((detector) => {
          if (!mountedRef.current) return
          objectReadyRef.current = Boolean(detector)
          if (detector) {
            console.log('[Proctoring] ✅ Mobile Phone & Secondary Device Detector Active')
          } else {
            console.warn('[Proctoring] ⚠️ Phone Detector unavailable')
          }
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
      faceReadyRef.current = false
      objectReadyRef.current = false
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
      if (streamRef.current) {
        try { streamRef.current.getTracks().forEach((t) => t.stop()) } catch {}
        streamRef.current = null
      }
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