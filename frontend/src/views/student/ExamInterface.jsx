// Copyright (c) 2026 Sharkgrid. All rights reserved.
"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'react-toastify'
import useAntiCheat from '../../hooks/useAntiCheat'
import useExamTimer from '../../hooks/useExamTimer'
import useAnswerAutoSave from '../../hooks/useAnswerAutoSave'
import useWebcamProctoring from '../../hooks/useWebcamProctoring'
import useNetworkGuard from '../../hooks/useNetworkGuard'
import { WifiOff } from 'lucide-react'
import { studentAPI } from '../../api/studentAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import dynamic from 'next/dynamic'

const CodeEditor = dynamic(() => import('../../components/CodeEditor'), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full items-center justify-center rounded-xl border border-slate-800 bg-slate-950 font-mono text-xs text-slate-400">
      Loading secure code editor...
    </div>
  ),
})
import { getErrorMessage } from '../../utils/errors'
import { getLanguageLabel } from '../../utils/codeTemplates'
import ExamWatermark from '../../components/ExamWatermark'
import { useAuth } from '../../context/AuthContext'
import { checkDeviceIntegrity, startKioskMode, stopKioskMode, onKioskUnpinned, onMultiWindowViolation, setScreenSecure } from '../../utils/securityNative'
import TCSKioskInterface from './TCSKioskInterface'
import ShiftTurnoverModal from '../../components/ShiftTurnoverModal'

function isMobileDevice() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const touchPoints = navigator.maxTouchPoints || 0
  return /android|iphone|ipad|ipod|mobile/i.test(ua) || touchPoints > 1
}

function isKioskClient() {
  if (typeof window === 'undefined') return false
  const ua = navigator?.userAgent || ''
  const hasKioskParam = (
    window.location.search.includes('kiosk=1') ||
    window.sessionStorage.getItem('testify_kiosk') === '1'
  )
  if (hasKioskParam) {
    try { window.sessionStorage.setItem('testify_kiosk', '1') } catch {}
  }
  return Boolean(
    (ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua)) || hasKioskParam
  )
}

function isFullscreenSupported() {
  if (typeof document === 'undefined') return false
  const doc = document
  const elm = doc.documentElement
  return Boolean(doc.fullscreenEnabled && elm && elm.requestFullscreen)
}

function ExamInterface() {
  const router = useRouter()
  const params = useParams()
  const examId = params?.id
  const searchParams = useSearchParams()

  const attemptId = searchParams.get('attemptId') || ''
  const [answerRows, setAnswerRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [optionsByQuestion, setOptionsByQuestion] = useState({})
  const [runResultByAnswer, setRunResultByAnswer] = useState({})
  const [runningByAnswer, setRunningByAnswer] = useState({})
  const [lockOverlayMessage, setLockOverlayMessage] = useState('')
  const [redirectScheduled, setRedirectScheduled] = useState(false)
  const [isSubmittingExam, setIsSubmittingExam] = useState(false)
  const [isKiosk] = useState(() => isKioskClient())
  const [isFullScreenActive, setIsFullScreenActive] = useState(() => isKioskClient())
  const [isMobile] = useState(() => isMobileDevice())
  const [fullscreenSupported] = useState(() => isFullscreenSupported())
  const { user } = useAuth()
  const [securityBlockReason, setSecurityBlockReason] = useState('')
  const [isShiftTurnover, setIsShiftTurnover] = useState(false)
  const [submittedCandidateData, setSubmittedCandidateData] = useState(null)

  const { answers, hydrate, updateAnswer, flushAll } = useAnswerAutoSave(attemptId)

  const exitFullScreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {})
    }
  }, [])

  const redirectToResults = useCallback(() => {
    if (redirectScheduled) {
      return
    }

    setRedirectScheduled(true)

    // Release native kiosk mode and exit full-screen mode on completion
    void stopKioskMode()
    void exitFullScreen()

    window.setTimeout(() => {
      router.replace('/student/results')
    }, 3000)
  }, [redirectScheduled, router, exitFullScreen])

  // Prevent closing tab
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (!redirectScheduled) {
        e.preventDefault()
        e.returnValue = 'Your exam is in progress. Are you sure you want to leave?'
        return e.returnValue
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [redirectScheduled])

  const handleViolationAutoSubmit = useCallback((reason) => {
    if (reason === 'camera_violation') {
      setLockOverlayMessage('Exam auto-submitted due to repeated proctoring violations.')
    } else if (reason === 'network_violation') {
      setLockOverlayMessage('Exam auto-submitted due to prolonged network disconnection.')
    } else if (reason === 'kiosk_unpinned_escape') {
      setLockOverlayMessage('Exam auto-submitted due to exiting kiosk lockdown mode.')
    } else {
      setLockOverlayMessage('Exam auto-submitted due to repeated tab switching.')
    }
    toast.info('Saving your answers...', { autoClose: 1500 })
    void flushAll().finally(() => {
      redirectToResults()
    })
  }, [flushAll, redirectToResults])

  const handleTimerAutoSubmit = useCallback(async () => {
    if (!attemptId) {
      return
    }

    setLockOverlayMessage('Exam auto-submitted because time is over.')

    try {
      toast.info('Saving your answers...', { autoClose: 1500 })
      await flushAll()
      await studentAPI.autoSubmitAttempt(attemptId)
      toast.error('Exam auto-submitted because time is up.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Auto-submit failed'))
    }
    redirectToResults()
  }, [attemptId, flushAll, redirectToResults])

  const timer = useExamTimer(attemptId, Boolean(attemptId), handleTimerAutoSubmit)
  const proctoringActive = Boolean(attemptId) && !redirectScheduled && !isSubmittingExam
  const { violations, isLocked } = useAntiCheat(attemptId, handleViolationAutoSubmit, proctoringActive)
  const { cameraStatus, violationCount: cameraViolations, previewStream } = useWebcamProctoring(attemptId, handleViolationAutoSubmit, proctoringActive, currentIndex + 1)
  const { isOffline, offlineSecondsLeft, networkViolations } = useNetworkGuard(attemptId, handleViolationAutoSubmit, proctoringActive)
  // Use a ref callback so srcObject is attached the instant the DOM node mounts,
  // avoiding the race where useEffect runs before the <video> element exists.
  const previewVideoRef = useRef(null)
  const setPreviewVideoRef = useCallback((node) => {
    previewVideoRef.current = node
    if (!node) return
    if (previewStream) {
      node.srcObject = previewStream
      void node.play().catch(() => {})
    }
  }, [previewStream])

  const violationCount = Math.max(violations, cameraViolations, networkViolations)

  useEffect(() => {
    if (isKiosk) {
      setIsFullScreenActive(true)
      return
    }
    if (!fullscreenSupported) {
      setIsFullScreenActive(true)
      return
    }
    const checkFS = () => {
      const active = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement)
      setIsFullScreenActive(active)
    }
    checkFS()
    document.addEventListener('fullscreenchange', checkFS)
    document.addEventListener('webkitfullscreenchange', checkFS)
    document.addEventListener('mozfullscreenchange', checkFS)
    document.addEventListener('MSFullscreenChange', checkFS)

    return () => {
      document.removeEventListener('fullscreenchange', checkFS)
      document.removeEventListener('webkitfullscreenchange', checkFS)
      document.removeEventListener('mozfullscreenchange', checkFS)
      document.removeEventListener('MSFullscreenChange', checkFS)
    }
  }, [fullscreenSupported])

  const handleManualFullScreen = async () => {
    try {
      const docElm = document.documentElement
      if (docElm.requestFullscreen) await docElm.requestFullscreen()
      else if (docElm.mozRequestFullScreen) await docElm.mozRequestFullScreen()
      else if (docElm.webkitRequestFullScreen) await docElm.webkitRequestFullScreen()
      else if (docElm.msRequestFullscreen) await docElm.msRequestFullscreen()
    } catch {
      toast.error('Failed to enter secure mode.')
    }
  }

  useEffect(() => {
    if (!attemptId) {
      toast.error('Invalid exam session. Start from exam instructions.')
      router.replace('/student/exams')
    }
  }, [attemptId, router])

  useEffect(() => {
    if (isLocked && !lockOverlayMessage) {
      setLockOverlayMessage('Exam auto-submitted due to repeated tab switching.')
      redirectToResults()
    }
  }, [isLocked, lockOverlayMessage, redirectToResults])

  useEffect(() => {
    const bootstrap = async () => {
      if (!attemptId) {
        return
      }

      setLoading(true)
      try {
        const serverAnswers = await hydrate()
        setAnswerRows(Array.isArray(serverAnswers) ? serverAnswers : [])
      } catch (error) {
        toast.error(getErrorMessage(error, 'Unable to initialize exam'))
        router.replace('/student/exams')
      } finally {
        setLoading(false)
      }
    }

    void bootstrap()
  }, [attemptId, examId, hydrate, router])

  // Native Device Integrity Check (Root & Emulator Block)
  useEffect(() => {
    let active = true
    const verifyIntegrity = async () => {
      const integrity = await checkDeviceIntegrity()
      if (!active) return
      if (!integrity.isSecure) {
        setSecurityBlockReason(integrity.reason || 'Device security check failed (Root or Emulator detected).')
      }
    }
    void verifyIntegrity()
    return () => { active = false }
  }, [])

  // Native Kiosk / LockTask Mode & Unpin Tripwire on Android
  useEffect(() => {
    if (!loading && attemptId && !securityBlockReason && !redirectScheduled) {
      void startKioskMode()
      void setScreenSecure(true)

      const unsubscribe = onKioskUnpinned(() => {
        toast.error('⚠️ Kiosk mode unpinned! Exam auto-submitted due to security violation.', {
          autoClose: false,
          closeOnClick: false,
        })
        handleViolationAutoSubmit('kiosk_unpinned_escape')
        void studentAPI.recordViolation(attemptId, { reason: 'kiosk_unpinned_escape' })
      })

      const unsubMulti = onMultiWindowViolation(() => {
        toast.error('⚠️ Split-screen or picture-in-picture detected! Exam auto-submitted.', {
          autoClose: false,
          closeOnClick: false,
        })
        handleViolationAutoSubmit('multi_window_split_screen')
        void studentAPI.recordViolation(attemptId, { reason: 'multi_window_split_screen' })
      })

      return () => {
        unsubscribe()
        unsubMulti()
        void stopKioskMode()
        void setScreenSecure(false)
      }
    }
  }, [loading, attemptId, securityBlockReason, redirectScheduled, handleViolationAutoSubmit])

  // Full-Screen Enforcement
  useEffect(() => {
    if (isKiosk || loading || !attemptId || !fullscreenSupported) return

    const enterFullScreen = async () => {
      try {
        const docElm = document.documentElement
        if (docElm.requestFullscreen) {
          await docElm.requestFullscreen()
        } else if (docElm.mozRequestFullScreen) {
          await docElm.mozRequestFullScreen()
        } else if (docElm.webkitRequestFullScreen) {
          await docElm.webkitRequestFullScreen()
        } else if (docElm.msRequestFullscreen) {
          await docElm.msRequestFullscreen()
        }
      } catch {
        toast.info('Please enable full-screen mode for maximum exam security.')
      }
    }

    const onFullScreenChange = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.mozFullScreenElement && !document.msFullscreenElement) {
        if (!redirectScheduled) {
          toast.warning('Warning: You exited full-screen mode. This is a security violation.')
          // This will be caught by useAntiCheat's blur/visibility detection as well, 
          // but we add an explicit toast here for clarity.
        }
      }
    }

    void enterFullScreen()
    document.addEventListener('fullscreenchange', onFullScreenChange)
    document.addEventListener('webkitfullscreenchange', onFullScreenChange)
    document.addEventListener('mozfullscreenchange', onFullScreenChange)
    document.addEventListener('MSFullscreenChange', onFullScreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', onFullScreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullScreenChange)
      document.removeEventListener('mozfullscreenchange', onFullScreenChange)
      document.removeEventListener('MSFullscreenChange', onFullScreenChange)
    }
  }, [loading, attemptId, redirectScheduled, fullscreenSupported])

  useEffect(() => {
    if (!attemptId) {
      return
    }

    const mcqQuestions = answerRows.filter((row) => row.question_type === 'mcq')

    if (mcqQuestions.length === 0) {
      return
    }

    // Populate pre-fetched options from API payload immediately (0 network requests)
    const initialOptions = {}
    const missingMcq = []
    mcqQuestions.forEach((row) => {
      if (Array.isArray(row.options) && row.options.length > 0) {
        initialOptions[row.question] = row.options
      } else {
        missingMcq.push(row)
      }
    })

    if (Object.keys(initialOptions).length > 0) {
      setOptionsByQuestion((prev) => ({ ...prev, ...initialOptions }))
    }

    // Only fallback to individual requests if options were not prefetched
    if (missingMcq.length === 0) {
      return
    }

    Promise.all(
      missingMcq.map(async (row) => {
        try {
          const { data } = await studentAPI.getQuestionOptions(row.question)
          return [row.question, Array.isArray(data) ? data : []]
        } catch {
          return [row.question, []]
        }
      }),
    ).then((entries) => {
      setOptionsByQuestion((prev) => ({ ...prev, ...Object.fromEntries(entries) }))
    })
  }, [attemptId, answerRows])

  const currentAnswer = useMemo(() => answerRows[currentIndex] || null, [answerRows, currentIndex])

  const currentExecutionResult = useMemo(() => {
    if (!currentAnswer) {
      return null
    }
    const result = runResultByAnswer[currentAnswer.id] || answers[currentAnswer.id]?.execution_result || null
    if (!result || (typeof result === 'object' && Object.keys(result).length === 0)) {
      return null
    }
    return result
  }, [answers, currentAnswer, runResultByAnswer])

  const progressLabel = useMemo(() => {
    if (answerRows.length === 0) {
      return '0 / 0'
    }
    return `${currentIndex + 1} / ${answerRows.length}`
  }, [currentIndex, answerRows.length])

  const onSubmitExam = async () => {
    if (!attemptId) {
      return
    }

    const confirmSubmit = window.confirm('Submit exam now? You cannot edit answers after submission.')
    if (!confirmSubmit) {
      return
    }

    try {
      setIsSubmittingExam(true)
      await flushAll()
      await studentAPI.submitAttempt(attemptId)
      toast.success('Exam submitted successfully')
      setRedirectScheduled(true)
      await exitFullScreen()
      if (isKiosk) {
        setSubmittedCandidateData({
          name: user?.full_name || user?.username || 'Candidate',
          roll: user?.roll_number || user?.id || 'TESTIFY-CBT',
          examTitle: examMeta?.title || 'Examination',
          submittedAt: new Date().toLocaleTimeString(),
        })
        setIsShiftTurnover(true)
      } else {
        router.replace('/student/results')
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to submit exam'))
      setIsSubmittingExam(false)
    }
  }

  const onRunCode = async () => {
    const isCodingQuestion = currentAnswer && (currentAnswer.question_type === 'coding' || currentAnswer.question_type === 'dsa')
    if (!isCodingQuestion) {
      return
    }

    if (currentAnswer.coding_language === 'html') {
      toast.info('Use HTML preview for this question. Server-side run is disabled for HTML/CSS.')
      return
    }

    const code = answers[currentAnswer.id]?.code_answer || ''
    if (!String(code).trim()) {
      toast.error('Write code before running test cases.')
      return
    }

    setRunningByAnswer((prev) => ({ ...prev, [currentAnswer.id]: true }))
    try {
      const { data } = await studentAPI.runCodingAnswer(currentAnswer.id, { code_answer: code })
      const result = data?.result || null
      if (result) {
        setRunResultByAnswer((prev) => ({ ...prev, [currentAnswer.id]: result }))
        toast.success(`Passed ${result.passed_count}/${result.total_cases} sample tests`)
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Code execution failed'))
    } finally {
      setRunningByAnswer((prev) => ({ ...prev, [currentAnswer.id]: false }))
    }
  }

  if (isShiftTurnover) {
    return <ShiftTurnoverModal candidateData={submittedCandidateData} />
  }

  if ((loading && answerRows.length === 0) || timer.loading) {
    return <LoadingSpinner text="Preparing exam interface" />
  }

  if (!isKiosk && !isFullScreenActive && !redirectScheduled && fullscreenSupported) {
    return (
      <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900 p-6 text-center text-white">
        <div className="max-w-md space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-500/10 text-teal-400">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">Secure Exam Mode Required</h2>
            <p className="text-sm text-slate-400">
              To ensure integrity, you must be in full-screen mode. Switching tabs or exiting full-screen will be recorded as a violation.
            </p>
          </div>
          <button
            onClick={handleManualFullScreen}
            className="w-full rounded-xl bg-teal-600 py-3 text-lg font-bold transition-all hover:bg-teal-500 hover:shadow-lg active:scale-95"
          >
            Enter Secure Mode & Start
          </button>
        </div>
      </div>
    )
  }

  if (securityBlockReason) {
    return (
      <div className="fixed inset-0 z-[102] flex flex-col items-center justify-center bg-slate-900 p-6 text-center text-white">
        <div className="max-w-md space-y-4 rounded-2xl border border-rose-500/30 bg-slate-800/90 p-8 shadow-2xl backdrop-blur-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/20 text-rose-500">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-rose-400">Security Check Failed</h2>
          <p className="text-sm text-slate-300">{securityBlockReason}</p>
          <p className="text-xs text-slate-400">
            Exams cannot be conducted inside an emulator or on a rooted device.
          </p>
          <button
            onClick={() => router.replace('/student/exams')}
            className="mt-4 rounded-xl bg-slate-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-600"
          >
            Return to Exams
          </button>
        </div>
      </div>
    )
  }

  if (lockOverlayMessage) {
    return (
      <div className="fixed inset-0 z-[101] flex flex-col items-center justify-center bg-slate-900/95 p-6 text-center text-white backdrop-blur-sm">
        <div className="max-w-md space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/20 text-rose-500">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold">Exam Locked</h2>
          <p className="text-slate-400">{lockOverlayMessage}</p>
          <p className="text-xs text-slate-500">Redirecting to results...</p>
        </div>
      </div>
    )
  }

  if (isKiosk) {
    return (
      <TCSKioskInterface
        user={user}
        attemptId={attemptId}
        answerRows={answerRows}
        currentIndex={currentIndex}
        setCurrentIndex={setCurrentIndex}
        optionsByQuestion={optionsByQuestion}
        answers={answers}
        updateAnswer={updateAnswer}
        timer={timer}
        violationCount={violationCount}
        cameraStatus={cameraStatus}
        previewStream={previewStream}
        setPreviewVideoRef={setPreviewVideoRef}
        isOffline={isOffline}
        offlineSecondsLeft={offlineSecondsLeft}
        runResultByAnswer={runResultByAnswer}
        runningByAnswer={runningByAnswer}
        onRunCode={onRunCode}
        onSubmitExam={onSubmitExam}
        isSubmittingExam={isSubmittingExam}
        lockOverlayMessage={lockOverlayMessage}
      />
    )
  }

  const containerStyle = (!fullscreenSupported && isMobile)
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 9999,
        overflow: 'hidden',
        background: '#f8fafc',
      }
    : undefined

  return (
    <div
      className="relative space-y-4 select-none"
      style={{
        ...containerStyle,
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none',
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      <ExamWatermark user={user} attemptId={attemptId} />
      {isOffline && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/98 p-6 text-center text-white backdrop-blur-2xl">
          <div className="max-w-md space-y-5 rounded-3xl border border-amber-500/30 bg-slate-800/95 p-8 shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400">
              <WifiOff className="h-10 w-10 animate-pulse" />
            </div>
            <h2 className="text-2xl font-black text-amber-400">Network Disconnected</h2>
            <p className="text-sm text-slate-300">
              Questions are locked to prevent unauthorized offline assistance. You must remain connected to the internet during the exam.
            </p>
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
              <p className="text-xs uppercase font-bold tracking-widest text-amber-300">Reconnect Grace Period</p>
              <p className="mt-1 text-4xl font-mono font-black text-white">{offlineSecondsLeft}s</p>
              <p className="mt-1 text-[11px] text-slate-400">A proctoring violation will be recorded if not reconnected in time.</p>
            </div>
            <p className="text-xs text-slate-400">
              Please verify your Wi-Fi or cellular data connection immediately.
            </p>
          </div>
        </div>
      )}
      {!fullscreenSupported && isMobile && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
          <p className="font-bold">Mobile Secure Mode</p>
          <p>Your device does not support fullscreen. Secure mode is simulated to keep the exam locked.</p>
        </div>
      )}
      <div className="fixed right-5 top-20 z-30 flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 shadow-sm">
        <span className={`h-2.5 w-2.5 rounded-full ${cameraStatus === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
        <span className="text-xs font-semibold text-slate-700">{cameraStatus === 'active' ? 'Camera active' : 'Camera off'}</span>
      </div>

      {previewStream && (
        <div className="fixed bottom-5 right-5 z-30 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-lg">
          <video
            ref={setPreviewVideoRef}
            className="h-28 w-40 object-cover"
            muted
            playsInline
            autoPlay
            onCanPlay={(e) => void e.target.play().catch(() => {})}
          />
        </div>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-2 p-4">
        <p className="text-sm font-semibold text-slate-700">Progress: {progressLabel}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip ${timer.danger ? 'border-rose-300 text-rose-700' : ''}`}>Time left: {timer.remainingLabel}</span>
          <span className="chip">Violations: {violationCount}</span>
        </div>
      </div>

      {!currentAnswer && (
        <div className="card p-4">
          <p className="text-sm text-slate-500">No answer records found for this attempt.</p>
        </div>
      )}

      {currentAnswer && (
        <div className="card p-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Question {currentIndex + 1} of {answerRows.length}
          </p>
          <h2 className="text-lg font-bold text-slate-900">{currentAnswer.question_text}</h2>
          <p className="mt-1 text-xs text-slate-500">Type: {currentAnswer.question_type} | Marks: {currentAnswer.question_marks}</p>

          {currentAnswer.question_type === 'subjective' ? (
            <textarea
              className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              rows={8}
              value={answers[currentAnswer.id]?.text_answer || ''}
              onChange={(event) => {
                updateAnswer(currentAnswer.id, {
                  text_answer: event.target.value,
                })
              }}
              placeholder="Type your answer here"
            />
          ) : currentAnswer.question_type === 'mcq' ? (
            <div className="mt-4 space-y-2">
              {(optionsByQuestion[currentAnswer.question] || []).map((option) => (
                <label key={option.id} className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-2">
                  <input
                    type="radio"
                    name={`mcq-${currentAnswer.id}`}
                    checked={answers[currentAnswer.id]?.selected_option === option.id}
                    onChange={() => {
                      updateAnswer(currentAnswer.id, {
                        selected_option: option.id,
                      })
                    }}
                  />
                  <span className="text-sm text-slate-700">{option.option_text}</span>
                </label>
              ))}

              {(optionsByQuestion[currentAnswer.question] || []).length === 0 && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                  MCQ options are unavailable from API. Contact admin if this persists.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-900">Problem:</span> {currentAnswer.problem_statement || 'No problem statement provided.'}</p>
                <p><span className="font-semibold text-slate-900">Input format:</span> {currentAnswer.input_format || '-'}</p>
                <p><span className="font-semibold text-slate-900">Output format:</span> {currentAnswer.output_format || '-'}</p>
                <p><span className="font-semibold text-slate-900">Constraints:</span> {currentAnswer.constraints || '-'}</p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Code editor</p>
                  <span className="rounded-full border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Language: {getLanguageLabel(currentAnswer.coding_language || 'python')}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">Locked by teacher</span>
                  <span className="text-[11px] text-slate-500">
                    Time limit: {currentAnswer.time_limit_seconds || 3}s | Memory: {currentAnswer.memory_limit_mb || 256} MB
                  </span>
                </div>
                <CodeEditor
                  value={answers[currentAnswer.id]?.code_answer || ''}
                  language={currentAnswer.coding_language || 'python'}
                  onChange={(value) => {
                    updateAnswer(currentAnswer.id, {
                      code_answer: value,
                    })
                  }}
                />
              </div>

              {currentAnswer.coding_language === 'html' && (
                <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Live preview (sandboxed)</p>
                  <iframe
                    title={`html-preview-${currentAnswer.id}`}
                    className="h-72 w-full rounded-lg border border-slate-200 bg-white"
                    sandbox="allow-scripts"
                    srcDoc={answers[currentAnswer.id]?.code_answer || ''}
                  />
                  <p className="text-xs text-slate-500">
                    HTML/CSS responses are preview-only and will be manually evaluated by the teacher.
                  </p>
                </div>
              )}

              <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sample test cases</p>
                {(currentAnswer.sample_test_cases || []).map((testCase, idx) => (
                  <div key={`${currentAnswer.id}-sample-${idx}`} className="rounded-lg border border-slate-200 p-2 text-xs">
                    <p className="font-semibold text-slate-800">Case {idx + 1}</p>
                    <p className="mt-1 text-slate-700">Input: {testCase?.input || '(empty)'}</p>
                    <p className="text-slate-700">Expected Output: {testCase?.output || '(empty)'}</p>
                  </div>
                ))}

                {(currentAnswer.sample_test_cases || []).length === 0 && (
                  <p className="text-xs text-slate-500">No sample test cases configured for this question.</p>
                )}

                {currentAnswer.question_type === 'dsa' && (
                  <p className="text-xs text-slate-500">
                    Final scoring for DSA uses hidden test cases that are not shown to students.
                  </p>
                )}
              </div>

              {currentAnswer.coding_language !== 'html' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRunCode}
                    disabled={Boolean(runningByAnswer[currentAnswer.id])}
                    className="rounded-xl border border-blue-300 px-3 py-2 text-xs font-semibold text-blue-700 disabled:opacity-60"
                  >
                    {runningByAnswer[currentAnswer.id] ? 'Running...' : 'Run Code'}
                  </button>
                  <p className="text-xs text-slate-500">Runs against sample test cases in secure sandbox mode.</p>
                </div>
              )}

              {currentExecutionResult && (
                <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Execution result</p>
                  <p className="text-sm font-semibold text-slate-800">
                    Passed {currentExecutionResult.passed_count || 0}/{currentExecutionResult.total_cases || 0}
                  </p>

                  {currentExecutionResult.detail && <p className="text-xs text-slate-500">{currentExecutionResult.detail}</p>}

                  {(currentExecutionResult.case_results
                    || currentExecutionResult.cases
                    || []).map((caseResult) => (
                    <div key={`${currentAnswer.id}-result-${caseResult.index}`} className="rounded-lg border border-slate-200 p-2 text-xs">
                      <p className="font-semibold text-slate-800">Case {caseResult.index}: {caseResult.passed ? 'Pass' : 'Fail'}</p>
                      <p className="text-slate-700">Expected: {caseResult.expected_output || '(empty)'}</p>
                      <p className="text-slate-700">Actual: {caseResult.actual_output || '(empty)'}</p>
                      {caseResult.error && <p className="text-rose-700">Error: {caseResult.error}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-2 p-4">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={(e) => {
              e.currentTarget.blur()
              setCurrentIndex((prev) => Math.max(prev - 1, 0))
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={currentIndex >= answerRows.length - 1}
            onClick={(e) => {
              e.currentTarget.blur()
              setCurrentIndex((prev) => Math.min(prev + 1, answerRows.length - 1))
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>

        <button
          type="button"
          onClick={onSubmitExam}
          disabled={Boolean(lockOverlayMessage)}
          className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white"
        >
          Final submit
        </button>
      </div>

      {lockOverlayMessage && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/80 p-4">
          <div className="max-w-xl rounded-2xl bg-white p-6 text-center">
            <h2 className="text-xl font-bold text-rose-700">Exam Submitted</h2>
            <p className="mt-3 text-sm text-slate-700">{lockOverlayMessage}</p>
            <p className="mt-2 text-xs text-slate-500">Redirecting to results...</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExamInterface
