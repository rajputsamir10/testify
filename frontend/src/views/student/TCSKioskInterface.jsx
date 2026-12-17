"use client"

import { useState, useMemo, useEffect } from 'react'
import {
  Clock,
  User,
  HelpCircle,
  AlertTriangle,
  CheckCircle2,
  X,
  Play,
  RotateCcw,
  WifiOff,
  ChevronLeft,
  ChevronRight,
  Filter,
  Eye,
  Camera,
  Battery,
  BatteryCharging,
  Wifi,
  ShieldCheck
} from 'lucide-react'
import dynamic from 'next/dynamic'
import ExamWatermark from '../../components/ExamWatermark'
import { getLanguageLabel } from '../../utils/codeTemplates'

const CodeEditor = dynamic(() => import('../../components/CodeEditor'), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full items-center justify-center rounded-lg border border-slate-300 bg-slate-950 font-mono text-xs text-slate-400">
      Loading code editor...
    </div>
  ),
})

/**
 * Enhanced TCS iON CBT (Computer Based Test) Interface
 * Authentically styled after national competitive examination systems (JEE, GATE, CAT).
 * Exclusively enabled in full-screen kiosk mode for Testify OS.
 */
export default function TCSKioskInterface({
  user,
  attemptId,
  answerRows = [],
  currentIndex = 0,
  setCurrentIndex,
  optionsByQuestion = {},
  answers = {},
  updateAnswer,
  timer,
  violationCount = 0,
  cameraStatus = 'off',
  previewStream,
  setPreviewVideoRef,
  isOffline = false,
  offlineSecondsLeft = 0,
  runResultByAnswer = {},
  runningByAnswer = {},
  onRunCode,
  onSubmitExam,
  isSubmittingExam = false,
  lockOverlayMessage = '',
}) {
  // 5 TCS Question States Tracking
  const [visitedIndices, setVisitedIndices] = useState(() => new Set([0]))
  const [markedForReviewIndices, setMarkedForReviewIndices] = useState(() => new Set())

  // UI state controls
  const [isPaletteOpen, setIsPaletteOpen] = useState(true)
  const [fontSize, setFontSize] = useState('normal') // 'normal' | 'large' | 'xl'
  const [paletteFilter, setPaletteFilter] = useState('all') // 'all' | 'answered' | 'not_answered' | 'review'

  // Modal dialog states
  const [showInstructionsModal, setShowInstructionsModal] = useState(false)
  const [showSubmitSummaryModal, setShowSubmitSummaryModal] = useState(false)

  // Real-time Battery & Network Telemetry for Exam Station
  const [batteryLevel, setBatteryLevel] = useState(null)
  const [isBatteryCharging, setIsBatteryCharging] = useState(false)
  const [isNetOnline, setIsNetOnline] = useState(true)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsNetOnline(navigator.onLine)
      const handleOnline = () => setIsNetOnline(true)
      const handleOffline = () => setIsNetOnline(false)
      window.addEventListener('online', handleOnline)
      window.addEventListener('offline', handleOffline)

      if ('getBattery' in navigator) {
        navigator.getBattery().then((battery) => {
          const updateBat = () => {
            setBatteryLevel(Math.round(battery.level * 100))
            setIsBatteryCharging(battery.charging)
          }
          updateBat()
          battery.addEventListener('levelchange', updateBat)
          battery.addEventListener('chargingchange', updateBat)
        }).catch(() => {})
      }

      return () => {
        window.removeEventListener('online', handleOnline)
        window.removeEventListener('offline', handleOffline)
      }
    }
  }, [])

  // Ensure current question is always marked as visited
  useEffect(() => {
    setVisitedIndices((prev) => {
      if (prev.has(currentIndex)) return prev
      const updated = new Set(prev)
      updated.add(currentIndex)
      return updated
    })
  }, [currentIndex])

  const currentAnswer = useMemo(() => answerRows[currentIndex] || null, [answerRows, currentIndex])

  // Helper: check if a question at index i has an answer recorded
  const hasAnswer = (index) => {
    const row = answerRows[index]
    if (!row) return false
    const ans = answers[row.id]
    if (!ans) return false

    if (row.question_type === 'mcq') {
      return ans.selected_option !== null && ans.selected_option !== undefined
    }
    if (row.question_type === 'subjective') {
      return Boolean(String(ans.text_answer || '').trim())
    }
    if (row.question_type === 'coding' || row.question_type === 'dsa') {
      return Boolean(String(ans.code_answer || '').trim())
    }
    return false
  }

  // Determine the 5-state category for any question index
  const getQuestionStatus = (index) => {
    const answered = hasAnswer(index)
    const isMarked = markedForReviewIndices.has(index)
    const isVisited = visitedIndices.has(index)

    if (answered && isMarked) return 'review_answered'
    if (answered && !isMarked) return 'answered'
    if (!answered && isMarked) return 'review_unanswered'
    if (!answered && isVisited) return 'not_answered'
    return 'not_visited'
  }

  // Aggregate counters for legend and summary
  const summaryCounts = useMemo(() => {
    let answered = 0
    let notAnswered = 0
    let notVisited = 0
    let reviewUnanswered = 0
    let reviewAnswered = 0

    answerRows.forEach((_, idx) => {
      const status = getQuestionStatus(idx)
      if (status === 'answered') answered += 1
      else if (status === 'not_answered') notAnswered += 1
      else if (status === 'review_unanswered') reviewUnanswered += 1
      else if (status === 'review_answered') reviewAnswered += 1
      else notVisited += 1
    })

    return {
      answered,
      notAnswered,
      notVisited,
      reviewUnanswered,
      reviewAnswered,
      total: answerRows.length,
    }
  }, [answerRows, answers, markedForReviewIndices, visitedIndices])

  // Mouse-only action handlers
  const handleSaveAndNext = () => {
    setMarkedForReviewIndices((prev) => {
      if (!prev.has(currentIndex)) return prev
      const next = new Set(prev)
      next.delete(currentIndex)
      return next
    })
    if (currentIndex < answerRows.length - 1) {
      setCurrentIndex(currentIndex + 1)
    }
  }

  const handleMarkForReviewAndNext = () => {
    setMarkedForReviewIndices((prev) => {
      const next = new Set(prev)
      next.add(currentIndex)
      return next
    })
    if (currentIndex < answerRows.length - 1) {
      setCurrentIndex(currentIndex + 1)
    }
  }

  const handleClearResponse = () => {
    if (!currentAnswer) return
    if (currentAnswer.question_type === 'mcq') {
      updateAnswer(currentAnswer.id, { selected_option: null })
    } else if (currentAnswer.question_type === 'subjective') {
      updateAnswer(currentAnswer.id, { text_answer: '' })
    } else if (currentAnswer.question_type === 'coding' || currentAnswer.question_type === 'dsa') {
      updateAnswer(currentAnswer.id, { code_answer: '' })
    }
    setMarkedForReviewIndices((prev) => {
      if (!prev.has(currentIndex)) return prev
      const next = new Set(prev)
      next.delete(currentIndex)
      return next
    })
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1)
    }
  }

  const handleJumpToQuestion = (targetIdx) => {
    setCurrentIndex(targetIdx)
  }

  // Execution result for coding questions
  const currentExecutionResult = useMemo(() => {
    if (!currentAnswer) return null
    const result = runResultByAnswer[currentAnswer.id] || answers[currentAnswer.id]?.execution_result || null
    if (!result || (typeof result === 'object' && Object.keys(result).length === 0)) return null
    return result
  }, [answers, currentAnswer, runResultByAnswer])

  // Dynamic font sizing classes
  const fontSizes = {
    normal: {
      question: 'text-base',
      option: 'text-sm',
    },
    large: {
      question: 'text-lg',
      option: 'text-base',
    },
    xl: {
      question: 'text-xl',
      option: 'text-lg',
    },
  }[fontSize] || { question: 'text-base', option: 'text-sm' }

  // Timer alert styling
  const timerStyle = timer?.danger
    ? 'border-rose-500 bg-rose-950/70 text-rose-300 animate-pulse shadow-rose-900/40'
    : timer?.warning
    ? 'border-amber-400 bg-amber-950/50 text-amber-300'
    : 'border-white/20 bg-black/40 text-amber-200'

  return (
    <div className="fixed inset-0 z-50 flex h-screen w-screen flex-col overflow-hidden bg-[#f4f7f9] font-sans select-none text-slate-800">
      <ExamWatermark user={user} attemptId={attemptId} />

      {/* ============================================================== */}
      {/* 1. TOP HEADER: Authentic TCS iON Exam Banner                   */}
      {/* ============================================================== */}
      <header className="flex h-14 w-full flex-shrink-0 items-center justify-between border-b border-[#0d2a4a] bg-[#103b64] px-4 text-white shadow-md">
        {/* Left: Test Platform & Exam Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 font-black tracking-wider text-teal-300">
            CBT
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white md:text-base">
              Testify Assessment System
            </h1>
            <p className="text-[11px] text-teal-200">
              National Examination Interface | Section: General
            </p>
          </div>
        </div>

        {/* Center: Upgraded Digital Countdown Timer (HH:MM:SS) */}
        <div className={`flex items-center gap-2.5 rounded-lg border px-4 py-1.5 shadow-md transition-all ${timerStyle}`}>
          {timer?.danger ? (
            <AlertTriangle className="h-4 w-4 animate-bounce text-rose-400" />
          ) : (
            <Clock className="h-4 w-4 text-amber-300" />
          )}
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-90">Time Left:</span>
          <span className="font-mono text-base font-black tracking-widest">
            {timer?.remainingLabel || '00:00:00'}
          </span>
        </div>

        {/* Station Hardware & Network Status Pills */}
        <div className="hidden items-center gap-2 lg:flex">
          {/* Battery Pill (if running on a battery-powered device/laptop) */}
          {batteryLevel !== null && (
            <div
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                batteryLevel <= 20
                  ? 'border-rose-400 bg-rose-950/40 text-rose-300 animate-pulse'
                  : 'border-white/20 bg-black/20 text-slate-200'
              }`}
              title={isBatteryCharging ? 'Charging' : `${batteryLevel}% Battery Remaining`}
            >
              {isBatteryCharging ? (
                <BatteryCharging className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
              ) : (
                <Battery className={`h-3.5 w-3.5 ${batteryLevel <= 20 ? 'text-rose-400' : 'text-emerald-400'}`} />
              )}
              <span className="font-mono">{batteryLevel}%</span>
            </div>
          )}

          {/* Network Connection Pill */}
          <div
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              isNetOnline && !isOffline
                ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
                : 'border-rose-500/40 bg-rose-950/40 text-rose-300 animate-pulse'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isNetOnline && !isOffline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            <span>{isNetOnline && !isOffline ? 'LAN Online' : 'LAN Offline'}</span>
          </div>

          {/* Proctoring Status Pill */}
          <div className="flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-950/30 px-2.5 py-0.5 text-[11px] font-bold text-teal-300">
            <Camera className="h-3 w-3 text-teal-400 animate-pulse" />
            <span>Proctor Active</span>
          </div>
        </div>

        {/* Right: Accessibility Controls, Instructions & Candidate Info */}
        <div className="flex items-center gap-3">
          {/* Font Resizer */}
          <div className="hidden items-center gap-1 rounded border border-white/20 bg-black/20 p-0.5 text-xs font-bold md:flex">
            <span className="px-1 text-[10px] text-slate-300">Font:</span>
            <button
              type="button"
              onClick={() => setFontSize('normal')}
              className={`rounded px-1.5 py-0.5 transition ${fontSize === 'normal' ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'}`}
              title="Standard Font Size"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontSize('large')}
              className={`rounded px-1.5 py-0.5 transition ${fontSize === 'large' ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'}`}
              title="Large Font Size"
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontSize('xl')}
              className={`rounded px-1.5 py-0.5 transition ${fontSize === 'xl' ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'}`}
              title="Extra Large Font Size"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowInstructionsModal(true)}
            className="flex items-center gap-1 rounded border border-white/30 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Instructions</span>
          </button>

          {/* Student Badge */}
          <div className="hidden items-center gap-2 border-l border-white/20 pl-3 lg:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500 font-bold text-white shadow-sm">
              {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'C'}
            </div>
            <div className="text-left leading-tight">
              <p className="text-xs font-bold text-white">{user?.full_name || user?.username || 'Candidate'}</p>
              <p className="text-[10px] text-teal-200">Roll: {user?.roll_number || user?.id || 'TESTIFY-CBT'}</p>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================== */}
      {/* 2. SUB-HEADER / SECTION TOOLBAR                                */}
      {/* ============================================================== */}
      <div className="flex h-9 w-full flex-shrink-0 items-center justify-between border-b border-slate-300 bg-[#e5ebf0] px-4 text-xs font-semibold text-slate-700">
        <div className="flex items-center gap-2">
          <span className="font-bold uppercase tracking-wider text-slate-900">Section:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="rounded-t border-t-2 border-[#103b64] bg-white px-3 py-1.5 font-bold text-[#103b64] shadow-sm"
            >
              Section 1 (General)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-slate-600">
          <div className="flex items-center gap-1">
            <span className="text-[11px]">Violations Recorded:</span>
            <span className={`rounded px-1.5 py-0.5 text-[11px] font-black ${violationCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'}`}>
              {violationCount}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[11px]">View In:</span>
            <span className="rounded border border-slate-300 bg-white px-2 py-0.5 font-bold text-slate-800">
              English
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. MAIN SPLIT BODY: Question Area + Collapsible Palette        */}
      {/* ============================================================== */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Floating Mini Proctoring Camera (Shown when palette is collapsed) */}
        {!isPaletteOpen && (
          <div className="fixed top-16 right-4 z-40 flex items-center gap-2 overflow-hidden rounded-lg border border-slate-300 bg-white p-1.5 shadow-lg">
            <div className="relative h-14 w-20 overflow-hidden rounded bg-slate-900">
              {previewStream ? (
                <video
                  ref={setPreviewVideoRef}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                  autoPlay
                  onCanPlay={(e) => void e.target.play().catch(() => {})}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400">
                  <Camera className="h-5 w-5" />
                </div>
              )}
            </div>
            <div className="pr-1 text-left">
              <div className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${cameraStatus === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <span className="text-[10px] font-bold text-slate-800">AI Active</span>
              </div>
              <p className="text-[9px] text-slate-500">Proctored</p>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------ */}
        {/* LEFT COLUMN: Question Area + Bottom TCS Actions              */}
        {/* ------------------------------------------------------------ */}
        <section className={`flex flex-col overflow-hidden bg-white transition-all duration-200 ${isPaletteOpen ? 'flex-1' : 'w-full'}`}>
          {/* Question Meta Bar */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-2.5">
            <div className="flex items-center gap-3">
              <span className="text-base font-black text-[#103b64]">
                Question No. {currentIndex + 1}
              </span>
              <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                {currentAnswer?.question_type || 'MCQ'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500">Marks for correct answer:</span>
              <span className="font-bold text-emerald-700">+{currentAnswer?.question_marks || 1}</span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500">Negative Marks:</span>
              <span className="font-bold text-rose-600">-0</span>
            </div>
          </div>

          {/* Question Scrollable Viewport */}
          <div className="flex-1 overflow-y-auto p-6">
            {!currentAnswer ? (
              <div className="flex h-full items-center justify-center text-slate-400">
                <p>No question loaded.</p>
              </div>
            ) : (
              <div className="max-w-4xl space-y-6">
                {/* Question Text */}
                <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <h2 className={`${fontSizes.question} font-medium leading-relaxed text-slate-900`}>
                    {currentAnswer.question_text}
                  </h2>
                </div>

                {/* Question Types Rendering */}
                {currentAnswer.question_type === 'subjective' ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Type Your Subjective Answer:
                    </p>
                    <textarea
                      rows={10}
                      className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                      placeholder="Type your detailed answer here..."
                      value={answers[currentAnswer.id]?.text_answer || ''}
                      onChange={(e) => {
                        updateAnswer(currentAnswer.id, { text_answer: e.target.value })
                      }}
                    />
                  </div>
                ) : currentAnswer.question_type === 'mcq' ? (
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Choose One Correct Option:
                    </p>
                    <div className="space-y-2">
                      {(optionsByQuestion[currentAnswer.question] || []).map((option, optIdx) => {
                        const optLetter = String.fromCharCode(65 + optIdx)
                        const isSelected = answers[currentAnswer.id]?.selected_option === option.id
                        return (
                          <label
                            key={option.id}
                            className={`flex cursor-pointer items-center gap-3.5 rounded-lg border p-3.5 transition-all ${
                              isSelected
                                ? 'border-teal-600 bg-teal-50/70 shadow-sm'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`tcs-mcq-${currentAnswer.id}`}
                              checked={isSelected}
                              onChange={() => {
                                updateAnswer(currentAnswer.id, { selected_option: option.id })
                              }}
                              className="h-4 w-4 text-teal-600 focus:ring-teal-500"
                            />
                            <span
                              className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-black ${
                                isSelected ? 'bg-teal-700 text-white' : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {optLetter}
                            </span>
                            <span className={`${fontSizes.option} font-medium text-slate-800`}>
                              {option.option_text}
                            </span>
                          </label>
                        )
                      })}

                      {(optionsByQuestion[currentAnswer.question] || []).length === 0 && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                          Options are being retrieved from the secure examination server...
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Coding / DSA Question Workspace */
                  <div className="space-y-4">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                      <p className="font-bold text-slate-900">Problem Statement:</p>
                      <p className="mt-1 text-slate-700">{currentAnswer.problem_statement || 'No additional problem statement.'}</p>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                        <p><span className="font-semibold text-slate-800">Input:</span> {currentAnswer.input_format || '-'}</p>
                        <p><span className="font-semibold text-slate-800">Output:</span> {currentAnswer.output_format || '-'}</p>
                        <p><span className="font-semibold text-slate-800">Constraints:</span> {currentAnswer.constraints || '-'}</p>
                        <p><span className="font-semibold text-slate-800">Language:</span> {getLanguageLabel(currentAnswer.coding_language || 'python')}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Code Editor</p>
                        {currentAnswer.coding_language !== 'html' && (
                          <button
                            type="button"
                            onClick={onRunCode}
                            disabled={Boolean(runningByAnswer[currentAnswer.id])}
                            className="flex items-center gap-1 rounded bg-[#103b64] px-3 py-1 text-xs font-bold text-white hover:bg-[#1a4f83] disabled:opacity-50"
                          >
                            <Play className="h-3 w-3" />
                            <span>{runningByAnswer[currentAnswer.id] ? 'Executing...' : 'Run Sample Cases'}</span>
                          </button>
                        )}
                      </div>
                      <CodeEditor
                        value={answers[currentAnswer.id]?.code_answer || ''}
                        language={currentAnswer.coding_language || 'python'}
                        onChange={(val) => {
                          updateAnswer(currentAnswer.id, { code_answer: val })
                        }}
                      />
                    </div>

                    {currentExecutionResult && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                        <p className="font-bold text-slate-800">
                          Execution Passed: {currentExecutionResult.passed_count || 0}/{currentExecutionResult.total_cases || 0}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ------------------------------------------------------------ */}
          {/* BOTTOM ACTIONS BAR: Mouse-Only Functional Buttons            */}
          {/* ------------------------------------------------------------ */}
          <footer className="flex h-16 w-full flex-shrink-0 items-center justify-between border-t border-slate-300 bg-[#e9eef2] px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkForReviewAndNext}
                className="rounded border border-[#4c1d95] bg-[#581c87] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#431407]"
              >
                Mark for Review & Next
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-100"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex <= 0}
                onClick={handlePrevious}
                className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="rounded border border-emerald-700 bg-[#15803d] px-6 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#166534]"
              >
                Save & Next
              </button>
            </div>
          </footer>
        </section>

        {/* ------------------------------------------------------------ */}
        {/* COLLAPSE / EXPAND TOGGLE DIVIDER BUTTON                     */}
        {/* ------------------------------------------------------------ */}
        <button
          type="button"
          onClick={() => setIsPaletteOpen((prev) => !prev)}
          className="z-30 flex h-12 w-4 items-center justify-center self-center rounded-l border border-r-0 border-slate-400 bg-slate-200 text-slate-700 transition hover:bg-slate-300 hover:text-slate-900"
          title={isPaletteOpen ? 'Collapse Question Palette (Expand Question)' : 'Expand Question Palette'}
        >
          {isPaletteOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* ------------------------------------------------------------ */}
        {/* RIGHT COLUMN: Candidate Box + Authentic Polygon Palette     */}
        {/* ------------------------------------------------------------ */}
        {isPaletteOpen && (
          <aside className="flex w-80 flex-shrink-0 flex-col border-l border-slate-300 bg-[#f8fafc] transition-all duration-200">
            {/* Top: AI Proctoring Webcam + Candidate Info */}
            <div className="border-b border-slate-300 bg-white p-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative h-20 w-28 flex-shrink-0 overflow-hidden rounded border border-slate-300 bg-slate-900 shadow-inner">
                  {previewStream ? (
                    <video
                      ref={setPreviewVideoRef}
                      className="h-full w-full object-cover"
                      muted
                      playsInline
                      autoPlay
                      onCanPlay={(e) => void e.target.play().catch(() => {})}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                      <User className="h-8 w-8" />
                      <span className="text-[9px]">Camera Init</span>
                    </div>
                  )}
                  <div className="absolute bottom-1 right-1 flex items-center gap-1 rounded bg-black/70 px-1 py-0.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${cameraStatus === 'active' ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                    <span className="text-[8px] font-bold text-white">{cameraStatus === 'active' ? 'LIVE' : 'OFF'}</span>
                  </div>
                </div>

                <div className="text-left leading-snug">
                  <p className="text-xs font-bold text-slate-900">{user?.full_name || user?.username || 'Candidate'}</p>
                  <p className="text-[10px] text-slate-500">ID: {user?.roll_number || user?.id || 'TESTIFY-CBT'}</p>
                  <p className="mt-1 text-[10px] font-semibold text-emerald-700">AI Proctoring Active</p>
                </div>
              </div>
            </div>

            {/* Legend: Authentic TCS Polygon Shapes */}
            <div className="border-b border-slate-300 bg-[#eaf0f5] p-2.5">
              <div className="grid grid-cols-2 gap-2 text-[11px] leading-tight text-slate-700">
                <div className="flex items-center gap-1.5">
                  <span className="tcs-shape-answered flex h-5 w-5 items-center justify-center text-[10px] font-bold shadow-sm">
                    {summaryCounts.answered}
                  </span>
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="tcs-shape-not-answered flex h-5 w-5 items-center justify-center text-[10px] font-bold shadow-sm">
                    {summaryCounts.notAnswered}
                  </span>
                  <span>Not Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="tcs-shape-not-visited flex h-5 w-5 items-center justify-center text-[10px] font-bold shadow-sm">
                    {summaryCounts.notVisited}
                  </span>
                  <span>Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="tcs-shape-marked flex h-5 w-5 items-center justify-center text-[10px] font-bold shadow-sm">
                    {summaryCounts.reviewUnanswered}
                  </span>
                  <span>Marked for Review</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5 pt-0.5">
                  <span className="tcs-shape-marked-answered relative flex h-5 w-5 items-center justify-center text-[10px] font-bold shadow-sm">
                    {summaryCounts.reviewAnswered}
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500" />
                  </span>
                  <span>Ans & Marked for Review (Evaluated)</span>
                </div>
              </div>
            </div>

            {/* Section Heading + Filter */}
            <div className="flex items-center justify-between border-b border-slate-300 bg-[#103b64] px-3 py-1.5 text-xs font-bold text-white">
              <span className="uppercase tracking-wider">Question Palette</span>
              <select
                value={paletteFilter}
                onChange={(e) => setPaletteFilter(e.target.value)}
                className="rounded border border-white/30 bg-white/10 px-1 py-0.5 text-[10px] font-bold text-white focus:outline-none"
              >
                <option value="all" className="text-slate-800">All ({answerRows.length})</option>
                <option value="answered" className="text-slate-800">Answered ({summaryCounts.answered})</option>
                <option value="not_answered" className="text-slate-800">Not Answered ({summaryCounts.notAnswered})</option>
                <option value="review" className="text-slate-800">Review ({summaryCounts.reviewUnanswered + summaryCounts.reviewAnswered})</option>
              </select>
            </div>

            {/* The Question Number Grid */}
            <div className="flex-1 overflow-y-auto p-3">
              <div className="grid grid-cols-5 gap-2.5">
                {answerRows.map((_, idx) => {
                  const qNum = idx + 1
                  const status = getQuestionStatus(idx)
                  const isCurrent = idx === currentIndex

                  // Filtering logic
                  if (paletteFilter === 'answered' && status !== 'answered') return null
                  if (paletteFilter === 'not_answered' && status !== 'not_answered') return null
                  if (paletteFilter === 'review' && status !== 'review_answered' && status !== 'review_unanswered') return null

                  let shapeClass = 'tcs-shape-not-visited'
                  if (status === 'answered') shapeClass = 'tcs-shape-answered'
                  else if (status === 'not_answered') shapeClass = 'tcs-shape-not-answered'
                  else if (status === 'review_unanswered') shapeClass = 'tcs-shape-marked'
                  else if (status === 'review_answered') shapeClass = 'tcs-shape-marked-answered'

                  return (
                    <button
                      key={`palette-${idx}`}
                      type="button"
                      onClick={() => handleJumpToQuestion(idx)}
                      className={`relative flex h-8 w-8 items-center justify-center text-xs font-black shadow-sm transition hover:scale-105 active:scale-95 ${shapeClass} ${
                        isCurrent ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                      }`}
                    >
                      {qNum < 10 ? `0${qNum}` : qNum}
                      {status === 'review_answered' && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-white bg-emerald-500" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Bottom Submit Button */}
            <div className="border-t border-slate-300 bg-[#e5ebf0] p-3">
              <button
                type="button"
                onClick={() => setShowSubmitSummaryModal(true)}
                disabled={Boolean(lockOverlayMessage) || isSubmittingExam}
                className="w-full rounded bg-[#0284c7] py-2.5 text-xs font-black uppercase tracking-widest text-white shadow transition hover:bg-[#0369a1] active:scale-98 disabled:opacity-50"
              >
                Submit Exam
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* ============================================================== */}
      {/* 4. MODALS & OVERLAYS                                           */}
      {/* ============================================================== */}

      {/* Modal: Instructions Modal */}
      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-lg border border-slate-300 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#103b64] px-4 py-3 text-white">
              <h3 className="text-sm font-bold">General Examination Instructions</h3>
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="rounded p-1 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs leading-relaxed text-slate-700">
              <p className="font-bold text-slate-900">Please read the following instructions carefully:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>The digital countdown clock in the top banner tracks time in <strong>Hours:Minutes:Seconds</strong>.</li>
                <li>When the timer reaches zero, the examination will automatically submit.</li>
                <li>Use <strong>Save & Next</strong> to confirm an answer and move forward.</li>
                <li>Questions marked for review are tagged with violet/purple circular badges.</li>
                <li>In national scoring, <em>Answered & Marked for Review</em> questions <strong>ARE evaluated</strong>.</li>
                <li>To change an answer, click another option or click <strong>Clear Response</strong>.</li>
                <li>Click the divider button (<strong>&lt; / &gt;</strong>) anytime to collapse the palette for maximum question reading space.</li>
              </ul>
            </div>
            <div className="border-t border-slate-200 bg-slate-50 p-3 text-right">
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="rounded bg-slate-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Authentic TCS Exam Summary Confirmation Modal */}
      {showSubmitSummaryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-lg border border-slate-300 bg-white shadow-2xl">
            <div className="border-b border-slate-200 bg-[#103b64] px-4 py-3 text-white">
              <h3 className="text-sm font-bold">Examination Submission Summary</h3>
            </div>
            <div className="p-5 text-xs text-slate-700">
              <p className="mb-3 font-semibold">Review your question summary before final submission:</p>
              <table className="w-full border-collapse border border-slate-300 text-center">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-800">
                    <th className="border border-slate-300 p-2">Section</th>
                    <th className="border border-slate-300 p-2">Total</th>
                    <th className="border border-slate-300 p-2 text-emerald-700">Answered</th>
                    <th className="border border-slate-300 p-2 text-rose-600">Not Answered</th>
                    <th className="border border-slate-300 p-2 text-purple-700">Marked for Review</th>
                    <th className="border border-slate-300 p-2 text-slate-500">Not Visited</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 p-2 font-bold text-slate-900">General</td>
                    <td className="border border-slate-300 p-2">{summaryCounts.total}</td>
                    <td className="border border-slate-300 p-2 font-bold text-emerald-700">{summaryCounts.answered}</td>
                    <td className="border border-slate-300 p-2 font-bold text-rose-600">{summaryCounts.notAnswered}</td>
                    <td className="border border-slate-300 p-2 font-bold text-purple-700">
                      {summaryCounts.reviewUnanswered + summaryCounts.reviewAnswered}
                    </td>
                    <td className="border border-slate-300 p-2 text-slate-500">{summaryCounts.notVisited}</td>
                  </tr>
                </tbody>
              </table>

              <p className="mt-4 text-center font-bold text-rose-600">
                Are you sure you want to submit? You cannot return to this test after submitting.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 p-3">
              <button
                type="button"
                onClick={() => setShowSubmitSummaryModal(false)}
                className="rounded border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                No, Resume Test
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitSummaryModal(false)
                  void onSubmitExam()
                }}
                disabled={isSubmittingExam}
                className="rounded bg-[#15803d] px-5 py-1.5 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-50"
              >
                {isSubmittingExam ? 'Submitting...' : 'Yes, Submit Exam'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Network Disconnection Overlay */}
      {isOffline && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/98 p-6 text-center text-white backdrop-blur-2xl">
          <div className="max-w-md space-y-4 rounded-2xl border border-amber-500/30 bg-slate-800 p-6 shadow-2xl">
            <WifiOff className="mx-auto h-12 w-12 text-amber-400 animate-pulse" />
            <h2 className="text-xl font-bold text-amber-400">Network Disconnected</h2>
            <p className="text-xs text-slate-300">
              Exam questions are locked to ensure integrity. Please check your network connection.
            </p>
            <p className="font-mono text-3xl font-black text-white">{offlineSecondsLeft}s</p>
          </div>
        </div>
      )}

      {/* Auto-Submit / Lock Overlay */}
      {lockOverlayMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 p-4 backdrop-blur-sm">
          <div className="max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
            <h2 className="text-lg font-bold text-rose-700">Exam Terminated</h2>
            <p className="mt-2 text-xs text-slate-700">{lockOverlayMessage}</p>
            <p className="mt-2 text-[11px] text-slate-400">Redirecting to results...</p>
          </div>
        </div>
      )}
    </div>
  )
}
