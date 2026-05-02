import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'

function useWebcamProctoring(attemptId, onAutoSubmit, active = true) {
  const [cameraStatus, setCameraStatus] = useState('loading')
  const [violationCount, setViolationCount] = useState(0)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const detectorRef = useRef(null)
  const intervalRef = useRef(null)
  const noFaceCountRef = useRef(0)
  const isDetectingRef = useRef(false)
  const processingRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    if (!active || !attemptId) return

    mountedRef.current = true

    const postViolation = async (source = 'no_face') => {
      if (processingRef.current) return

      processingRef.current = true
      try {
        const { data } = await studentAPI.recordViolation(attemptId)
        if (!mountedRef.current) return

        const nextViolationCount = Number(data?.violation_count || 0)
        setViolationCount(nextViolationCount)

        if (data?.auto_submitted) {
          toast.error(`Exam auto-submitted after ${nextViolationCount} proctoring violations.`, {
            autoClose: false,
            closeOnClick: false,
          })
          onAutoSubmit?.('camera_violation')
          return
        }

        if (source === 'no_face') {
          toast.warning(
            `No face detected. Please stay in front of your camera. Violations: ${nextViolationCount}/2.`,
            { autoClose: 5000 },
          )
        } else if (source === 'camera_denied') {
          toast.error(
            `Camera access denied. Violation ${nextViolationCount}/2 recorded.`,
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

    const runDetection = async () => {
      if (isDetectingRef.current) return
      const video = videoRef.current
      if (!video || video.readyState < 2) return

      isDetectingRef.current = true
      try {
        await detectorRef.current.send({ image: video })
      } catch {
        // Detection failure on a single frame is non-fatal.
      } finally {
        isDetectingRef.current = false
      }
    }

    const initialize = async () => {
      // Add a slight delay to allow the browser to release the camera from the disclaimer check
      await new Promise(r => setTimeout(r, 500))

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        if (!mountedRef.current) {
          stream.getTracks().forEach((track) => track.stop())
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

        const FaceDetectionCtor = window.FaceDetection

        if (!FaceDetectionCtor) {
          console.warn('[Proctoring] FaceDetection not available, skipping detection setup.')
          return
        }

        const detector = new FaceDetectionCtor({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`,
        })

        detector.setOptions({
          modelSelection: 0,
          minDetectionConfidence: 0.5,
        })

        detector.onResults((results) => {
          if (!mountedRef.current) return
          const found = Array.isArray(results?.detections) && results.detections.length > 0
          
          console.log(`[Proctoring] AI Status: ${found ? 'FACE FOUND' : 'NO FACE'}`)

          if (!found) {
            noFaceCountRef.current += 1
            console.warn(`[Proctoring] Warning ${noFaceCountRef.current}/2: Face missing from frame.`)
            
            if (noFaceCountRef.current >= 2) {
              noFaceCountRef.current = 0
              console.error('[Proctoring] Recording violation: no_face')
              void postViolation('no_face')
            }
          } else {
            // Face found, reset the consecutive "no face" counter
            noFaceCountRef.current = 0
          }
        })

        detectorRef.current = detector

        if (!mountedRef.current) return

        intervalRef.current = window.setInterval(() => {
          void runDetection()
        }, 3000)
      } catch (err) {
        if (!mountedRef.current) return

        console.error('[Proctoring] Camera Start Error:', err)
        setCameraStatus('denied')
        
        // Only post violation if it's an actual 'NotAllowedError' or 'NotFoundError'
        // Avoid punishing students for temporary hardware lag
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
        try { detectorRef.current.close() } catch {
          // Ignore cleanup errors.
        }
        detectorRef.current = null
      }

      if (streamRef.current) {
        try {
          streamRef.current.getTracks().forEach((track) => track.stop())
        } catch {
          // Ignore cleanup errors.
        }
        streamRef.current = null
      }

      if (videoRef.current) {
        try {
          if (videoRef.current.parentNode) {
            videoRef.current.parentNode.removeChild(videoRef.current)
          }
          videoRef.current.srcObject = null
        } catch {
          // Ignore cleanup errors.
        }
        videoRef.current = null
      }
    }
  }, [attemptId, active, onAutoSubmit])

  return { cameraStatus, violationCount }
}

export default useWebcamProctoring
