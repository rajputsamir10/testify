// Copyright (c) 2026 Sharkgrid. All rights reserved.
"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Video,
  Shield,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Send,
  RefreshCw,
  User,
  Clock,
  Smartphone,
  Users,
  Ban,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  X,
  FileText,
  AlertOctagon,
  Laptop,
  RotateCcw
} from 'lucide-react'
import { toast } from 'react-toastify'
import { examAPI } from '../../api/examAPI'
import StationManagementPanel from '../../components/StationManagementPanel'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getErrorMessage } from '../../utils/errors'

export default function LiveExamMonitor({ examId }) {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [data, setData] = useState({ exam: null, students: [] })
  const [activeFilter, setActiveFilter] = useState('all') // 'all' | 'in_progress' | 'flagged' | 'terminated'
  const [searchQuery, setSearchQuery] = useState('')
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(true)
  const [gridDensity, setGridDensity] = useState('standard') // 'compact' | 'standard' | 'large'
  const [isFullscreen, setIsFullscreen] = useState(false)
  const prevViolationsRef = useRef({})

  // Modals state
  const [selectedStudentForEvidence, setSelectedStudentForEvidence] = useState(null)
  const [warningModalStudent, setWarningModalStudent] = useState(null)
  const [warningMessage, setWarningMessage] = useState('')
  const [sendingAction, setSendingAction] = useState(false)
  const [showStationsPanel, setShowStationsPanel] = useState(false)

  // WebRTC Live Stream Modal & Stream State
  const [liveStreamStudent, setLiveStreamStudent] = useState(null)
  const [webrtcStatus, setWebrtcStatus] = useState('connecting') // 'connecting' | 'connected' | 'failed'
  const [isAudioMuted, setIsAudioMuted] = useState(false)
  const [activeStreams, setActiveStreams] = useState({}) // { [attemptId]: MediaStream }
  const liveVideoRef = useRef(null)
  const peerConnectionRef = useRef(null)

  // Sound chime synthesizer on violation
  const playViolationChime = useCallback(() => {
    if (!soundAlertsEnabled) return
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.frequency.setValueAtTime(880, ctx.currentTime) // A5
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.14) // D6
      gain.gain.setValueAtTime(0.35, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.38)
      osc.start()
      osc.stop(ctx.currentTime + 0.4)
    } catch {}
  }, [soundAlertsEnabled])

  // Fullscreen Wall Toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {})
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {})
      }
    }
  }

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  // Fetch live monitor data
  const fetchMonitorData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true)
    try {
      const response = await examAPI.getLiveExamMonitor(examId)
      const monitorData = response.data || { exam: null, students: [] }
      setData(monitorData)

      // Check for new violations across candidate tiles to trigger chime
      const currentStudents = monitorData.students || []
      let newViolationFound = false
      for (const s of currentStudents) {
        const prevCount = prevViolationsRef.current[s.attempt_id]
        if (typeof prevCount === 'number' && s.violation_count > prevCount) {
          newViolationFound = true
          toast.error(`🚨 Cheating Strike: ${s.name} (${s.violation_count}/2)`, {
            autoClose: 6000,
          })
        }
        prevViolationsRef.current[s.attempt_id] = s.violation_count
      }
      if (newViolationFound) {
        playViolationChime()
      }
    } catch (err) {
      if (isManual) {
        toast.error(getErrorMessage(err, 'Failed to update live monitor data.'))
      }
    } finally {
      setLoading(false)
      if (isManual) setRefreshing(false)
    }
  }, [examId, playViolationChime])

  useEffect(() => {
    void fetchMonitorData()
  }, [fetchMonitorData])

  // Periodic polling every 2 seconds for real-time classroom grid updates + instant refresh on window focus
  useEffect(() => {
    const handleFocus = () => void fetchMonitorData(false)
    window.addEventListener('focus', handleFocus)

    if (!autoRefresh) {
      return () => window.removeEventListener('focus', handleFocus)
    }

    const interval = setInterval(() => {
      void fetchMonitorData(false)
    }, 2000)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', handleFocus)
    }
  }, [autoRefresh, fetchMonitorData])

  // Filter & priority sort students (Flagged/Violations float to top)
  const filteredStudents = (data.students || [])
    .filter((s) => {
      const matchesSearch =
        (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.roll_number || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.email || '').toLowerCase().includes(searchQuery.toLowerCase())

      if (!matchesSearch) return false

      if (activeFilter === 'in_progress') return s.status === 'in_progress'
      if (activeFilter === 'flagged') return s.violation_count > 0 || (s.violation_log && s.violation_log.length > 0)
      if (activeFilter === 'terminated') return s.is_auto_submitted || s.status === 'submitted'
      return true
    })
    .sort((a, b) => {
      // 1. Put highest violations at the top
      if (b.violation_count !== a.violation_count) {
        return b.violation_count - a.violation_count
      }
      // 2. Put live active online students ahead of offline
      if (a.is_online !== b.is_online) {
        return a.is_online ? -1 : 1
      }
      return (a.name || '').localeCompare(b.name || '')
    })

  // Disciplinary Actions
  const handleSendWarning = async () => {
    if (!warningModalStudent || !warningMessage.trim()) return
    setSendingAction(true)
    try {
      await examAPI.sendTeacherWarning(warningModalStudent.attempt_id, warningMessage.trim())
      toast.success(`Warning dispatched to ${warningModalStudent.name}`)
      setWarningModalStudent(null)
      setWarningMessage('')
      void fetchMonitorData(true)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send warning.'))
    } finally {
      setSendingAction(false)
    }
  }

  const handleIssueStrike = async (student) => {
    if (!confirm(`Issue an official violation strike to ${student.name}? (Current: ${student.violation_count}/2)`)) return
    try {
      await examAPI.sendTeacherViolation(student.attempt_id, 'teacher_issued_strike')
      toast.warning(`Violation strike recorded for ${student.name}`)
      void fetchMonitorData(true)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to issue strike.'))
    }
  }

  const handleRevokeStrike = async (student) => {
    const isAutoSub = student.is_auto_submitted || (student.status === 'submitted' && student.violation_count >= 2)
    const promptMessage = isAutoSub
      ? `Pardon false detection and re-open exam session for ${student.name}?\nTheir auto-submitted status will be cancelled and exam resumed.\nEnter reason / note:`
      : `Revoke 1 violation strike for ${student.name}? (Current: ${student.violation_count}/2)\nEnter brief note / reason:`

    const reason = prompt(promptMessage, 'False alarm - reviewed by invigilator')
    if (reason === null) return
    try {
      const res = await examAPI.revokeTeacherViolation(student.attempt_id, reason.trim())
      const msg = res.data?.message || (isAutoSub ? 'Exam re-opened successfully!' : `Violation strike revoked for ${student.name}`)
      toast.success(msg)
      void fetchMonitorData(true)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to revoke strike or re-open exam.'))
    }
  }

  const handleTerminateAttempt = async (student) => {
    const reason = prompt(`Enter official reason for terminating ${student.name}'s exam:`, 'Observed unauthorized cheating materials.')
    if (reason === null) return
    try {
      await examAPI.terminateExamAttempt(student.attempt_id, reason || 'teacher_terminated_for_cheating')
      toast.error(`Exam terminated for ${student.name}. Attempt auto-submitted.`)
      void fetchMonitorData(true)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to terminate exam.'))
    }
  }

  // WebRTC Direct Stream Handler (Continuous 30 FPS Live Video)
  const startLiveWebRTC = async (student) => {
    setLiveStreamStudent(student)
    setWebrtcStatus('connecting')

    try {
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close()
      }

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      })
      peerConnectionRef.current = pc

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          const stream = event.streams[0]
          setActiveStreams((prev) => ({ ...prev, [student.attempt_id]: stream }))
          if (liveVideoRef.current) {
            liveVideoRef.current.srcObject = stream
          }
          setWebrtcStatus('connected')
        }
      }

      // Add transceivers to receive both video and audio
      pc.addTransceiver('video', { direction: 'recvonly' })
      pc.addTransceiver('audio', { direction: 'recvonly' })

      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      // Wait briefly for ICE candidates to gather into SDP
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

      // Send SDP offer via signaling API
      await examAPI.sendTeacherWebRTCSignal(student.attempt_id, {
        teacher_offer: JSON.stringify(pc.localDescription || offer),
        role: 'teacher',
      })

      // Poll for student answer
      let attempts = 0
      const pollAnswer = setInterval(async () => {
        attempts++
        if (attempts > 20) {
          clearInterval(pollAnswer)
          if (webrtcStatus === 'connecting') setWebrtcStatus('failed')
          return
        }

        try {
          const res = await examAPI.getLiveExamMonitor(examId)
          const target = (res.data?.students || []).find((s) => s.attempt_id === student.attempt_id)
          const sig = target?.webrtc_signaling || {}
          if (sig.student_answer && pc.signalingState !== 'stable') {
            clearInterval(pollAnswer)
            await pc.setRemoteDescription(new RTCSessionDescription(JSON.parse(sig.student_answer)))
            setWebrtcStatus('connected')
          }
        } catch {
          // ignore
        }
      }, 750)

    } catch (err) {
      console.error('WebRTC error:', err)
      setWebrtcStatus('failed')
    }
  }

  const closeLiveWebRTC = () => {
    if (liveStreamStudent) {
      void examAPI.sendTeacherWebRTCSignal(liveStreamStudent.attempt_id, { action: 'reset' }).catch(() => {})
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close()
      peerConnectionRef.current = null
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null
    }
    setLiveStreamStudent(null)
  }

  if (loading) {
    return <LoadingSpinner text="Connecting to Live Exam Command Center..." />
  }

  const exam = data.exam || {}
  const inProgressCount = exam.in_progress_count || 0
  const autoSubmittedCount = exam.auto_submitted_count || 0
  const flaggedCount = (data.students || []).filter((s) => s.violation_count > 0).length

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6 space-y-6">
      {/* ── Top Bar / Command Center Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
            </span>
            <span className="text-xs font-black uppercase tracking-widest text-rose-400">Live Exam Command Center</span>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
              Auto-Sync: 2.5s
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">{exam.title || 'Examination'}</h1>
          <p className="text-xs text-slate-400">
            Duration: <strong className="text-slate-200">{exam.duration_minutes} Mins</strong> • Total Questions: <strong className="text-slate-200">{exam.total_questions}</strong>
          </p>
        </div>

        {/* Live Counters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <p className="text-[10px] uppercase font-bold text-slate-400">Active Now</p>
            <p className="text-xl font-black text-emerald-400">{inProgressCount}</p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <p className="text-[10px] uppercase font-bold text-slate-400">AI Flagged</p>
            <p className="text-xl font-black text-amber-400">{flaggedCount}</p>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl px-4 py-2.5 text-center min-w-[90px]">
            <p className="text-[10px] uppercase font-bold text-slate-400">Auto-Submitted</p>
            <p className="text-xl font-black text-rose-400">{autoSubmittedCount}</p>
          </div>
          <button
            onClick={() => void fetchMonitorData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-3 rounded-2xl transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* ── Filters & Search Controls ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-1.5 w-full sm:w-auto">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'all' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            All Candidates ({data.students.length})
          </button>
          <button
            onClick={() => setActiveFilter('in_progress')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'in_progress' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            🟢 Live Active ({inProgressCount})
          </button>
          <button
            onClick={() => setActiveFilter('flagged')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'flagged' ? 'bg-amber-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            ⚠️ Flagged by AI ({flaggedCount})
          </button>
          <button
            onClick={() => setActiveFilter('terminated')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'terminated' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            🚨 Auto-Submitted ({autoSubmittedCount})
          </button>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by name, roll number, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>
      </div>

      {/* ── Sub-bar: Grid Density, Sound Alert Toggle, and Fullscreen Wall ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Grid Density:</span>
          <button
            onClick={() => setGridDensity('compact')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              gridDensity === 'compact' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-800/60'
            }`}
          >
            Compact (Dense)
          </button>
          <button
            onClick={() => setGridDensity('standard')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              gridDensity === 'standard' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-800/60'
            }`}
          >
            Standard
          </button>
          <button
            onClick={() => setGridDensity('large')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              gridDensity === 'large' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white bg-slate-800/60'
            }`}
          >
            Large (Focus)
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowStationsPanel((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              showStationsPanel
                ? 'bg-indigo-950/60 border-indigo-500/50 text-cyan-300'
                : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title="Approve or revoke BYOD Testify OS stations"
          >
            <Laptop className="h-3.5 w-3.5" />
            Stations
          </button>

          <button
            onClick={() => setSoundAlertsEnabled(!soundAlertsEnabled)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              soundAlertsEnabled
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400 hover:bg-emerald-900/30'
                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Toggle automated audio chime on violation strike"
          >
            {soundAlertsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundAlertsEnabled ? 'Sound Alerts: ON' : 'Sound Alerts: MUTED'}
          </button>

          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 transition-colors"
            title="Enter Fullscreen Video Wall for Exam Hall Projectors"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Wall'}
          </button>
        </div>
      </div>

      {showStationsPanel && (
        <div className="mb-4">
          <StationManagementPanel />
        </div>
      )}

      {/* ── Real-Time Classroom Video Grid ── */}
      {filteredStudents.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
          <Users className="h-12 w-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-slate-300">No Candidates Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No students match the current filter or search criteria for this exam session.
          </p>
        </div>
      ) : (
        <div
          className={
            gridDensity === 'compact'
              ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3'
              : gridDensity === 'large'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
          }
        >
          {filteredStudents.map((student) => {
            const hasPhone = (student.violation_log || []).some((v) => v.reason === 'cell_phone_detected')
            const isAutoSub = student.is_auto_submitted
            const isTerminated = student.status === 'submitted'

            return (
              <div
                key={student.attempt_id}
                className={`relative flex flex-col bg-slate-900 rounded-3xl border overflow-hidden transition-all duration-300 shadow-xl ${
                  isAutoSub
                    ? 'border-rose-600/80 bg-rose-950/20 ring-1 ring-rose-500/40'
                    : student.violation_count > 0
                    ? 'border-rose-500 bg-rose-950/20 ring-2 ring-rose-500 animate-pulse'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* ── Student Live Video Feed Window ── */}
                <div
                  onClick={() => startLiveWebRTC(student)}
                  className="relative aspect-video bg-black flex items-center justify-center overflow-hidden cursor-pointer group"
                  title="Click to view full-resolution live video & audio"
                >
                  {/* If active live stream exists for this student, show real-time video */}
                  {activeStreams[student.attempt_id] ? (
                    <video
                      ref={(el) => {
                        if (el && activeStreams[student.attempt_id]) {
                          if (el.srcObject !== activeStreams[student.attempt_id]) {
                            el.srcObject = activeStreams[student.attempt_id]
                          }
                        }
                      }}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : student.latest_frame ? (
                    <img
                      src={student.latest_frame}
                      alt={student.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-600 space-y-2 p-4 text-center">
                      <User className="h-10 w-10 text-slate-700" />
                      <span className="text-[11px] font-semibold text-slate-500">Live Camera Standby</span>
                    </div>
                  )}

                  {/* Hover Overlay with Live Video Launch */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 pointer-events-none">
                    <span className="bg-indigo-600/90 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg backdrop-blur-sm">
                      <Video className="h-3.5 w-3.5" />
                      Expand Live Video
                    </span>
                  </div>

                  {/* Top Badges overlay */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                    {/* Live Online Dot */}
                    <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          activeStreams[student.attempt_id]
                            ? 'bg-rose-500 animate-ping'
                            : student.is_online
                            ? 'bg-emerald-400 animate-pulse'
                            : 'bg-slate-500'
                        }`}
                      />
                      <span className="text-[9px] font-black uppercase tracking-wider text-white">
                        {activeStreams[student.attempt_id] ? 'Streaming 30 FPS' : student.is_online ? 'Live Feed' : 'Offline'}
                      </span>
                    </div>

                    {/* Environment Pill (Testify OS vs Web) */}
                    <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                      {student.client_type?.includes('TestifyOS') || student.client_type?.includes('Kiosk') ? (
                        <>
                          <Shield className="h-3 w-3 text-indigo-400" />
                          <span className="text-[9px] font-black text-indigo-300">Testify OS</span>
                        </>
                      ) : (
                        <>
                          <Laptop className="h-3 w-3 text-slate-400" />
                          <span className="text-[9px] font-medium text-slate-300">Web Browser</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bottom Video Progress overlay */}
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                    <span className="bg-black/70 backdrop-blur-md text-[10px] font-bold text-slate-200 px-2 py-0.5 rounded-md">
                      Q {student.current_question_index} / {exam.total_questions}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        student.violation_count >= 2
                          ? 'bg-rose-600 text-white'
                          : student.violation_count === 1
                          ? 'bg-amber-600 text-white'
                          : 'bg-emerald-600/80 text-white'
                      }`}
                    >
                      Violations: {student.violation_count}/2
                    </span>
                  </div>
                </div>

                {/* ── Student Metadata & Details ── */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-black text-white leading-tight">{student.name}</h4>
                        <p className="text-xs text-slate-400 font-mono mt-0.5">
                          Roll: <strong className="text-slate-200">{student.roll_number || 'N/A'}</strong>
                        </p>
                      </div>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider ${
                          isAutoSub
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : isTerminated
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {isAutoSub ? 'Auto-Submitted' : isTerminated ? 'Submitted' : 'In Progress'}
                      </span>
                    </div>

                    {/* AI Alerts summary */}
                    <div className="mt-2.5">
                      {hasPhone ? (
                        <div className="flex items-center gap-1.5 text-xs text-rose-400 font-bold bg-rose-950/30 border border-rose-800/40 px-2.5 py-1.5 rounded-xl">
                          <Smartphone className="h-3.5 w-3.5 shrink-0 animate-bounce" />
                          <span>Phone Detected by AI!</span>
                        </div>
                      ) : student.violation_count > 0 ? (
                        <div className="flex items-center gap-1.5 text-xs text-amber-400 font-bold bg-amber-950/30 border border-amber-800/40 px-2.5 py-1.5 rounded-xl">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>AI Proctoring Warning Recorded</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium bg-emerald-950/20 border border-emerald-800/30 px-2.5 py-1.5 rounded-xl">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Session Clean • Normal</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ── Disciplinary Controls & Evidence Buttons ── */}
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => startLiveWebRTC(student)}
                        className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2 text-xs font-bold shadow-md shadow-indigo-600/30 transition-all"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Live Video
                      </button>
                      <button
                        onClick={() => setSelectedStudentForEvidence(student)}
                        className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl py-2 text-xs font-bold transition-all"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Evidence Vault
                      </button>
                    </div>

                    {isAutoSub ? (
                      <button
                        onClick={() => void handleRevokeStrike(student)}
                        className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl py-2 text-xs font-bold shadow-md shadow-emerald-600/30 transition-all"
                        title="Pardon false AI violations and re-open candidate's exam session"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Pardon & Re-Open Exam
                      </button>
                    ) : !isTerminated ? (
                      <div className={`grid ${student.violation_count > 0 ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5`}>
                        <button
                          onClick={() => setWarningModalStudent(student)}
                          className="flex items-center justify-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-xl py-1 text-[11px] font-bold transition-all"
                          title="Send Real-Time Warning Banner"
                        >
                          <Send className="h-3 w-3" />
                          Warn
                        </button>
                        <button
                          onClick={() => void handleIssueStrike(student)}
                          className="flex items-center justify-center gap-1 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-xl py-1 text-[11px] font-bold transition-all"
                          title="Issue Manual Penalty Strike"
                        >
                          <AlertOctagon className="h-3 w-3" />
                          Strike
                        </button>
                        {student.violation_count > 0 && (
                          <button
                            onClick={() => void handleRevokeStrike(student)}
                            className="flex items-center justify-center gap-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl py-1 text-[11px] font-bold transition-all"
                            title="Pardon / Revoke 1 Strike (False Alarm)"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Revoke
                          </button>
                        )}
                        <button
                          onClick={() => void handleTerminateAttempt(student)}
                          className="flex items-center justify-center gap-1 bg-red-600 hover:bg-red-700 text-white rounded-xl py-1 text-[11px] font-bold transition-all shadow-sm"
                          title="Terminate Exam & Auto-Submit Immediately"
                        >
                          <Ban className="h-3 w-3" />
                          Terminate
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── MODAL 1: Incident Evidence Vault (Photo Proof & Audit Trail) ── */}
      {selectedStudentForEvidence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Incident Evidence Vault</h3>
                  <p className="text-xs text-slate-400">
                    Candidate: <strong className="text-slate-200">{selectedStudentForEvidence.name}</strong> • Roll: <strong className="text-slate-200">{selectedStudentForEvidence.roll_number}</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentForEvidence(null)}
                className="h-8 w-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Exam Metadata Card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/80">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">Attempt Status</span>
                  <p className="text-xs font-black text-white mt-0.5">{selectedStudentForEvidence.status}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">Auto-Submitted</span>
                  <p className={`text-xs font-black mt-0.5 ${selectedStudentForEvidence.is_auto_submitted ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {selectedStudentForEvidence.is_auto_submitted ? 'YES (Integrity Tripwire)' : 'No (Normal)'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">Total Violations</span>
                  <p className="text-xs font-black text-amber-400 mt-0.5">{selectedStudentForEvidence.violation_count} / 2</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">Environment</span>
                  <p className="text-xs font-black text-indigo-400 mt-0.5">{selectedStudentForEvidence.client_type}</p>
                </div>
              </div>

              {/* Photo Evidence & Log Entries */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                  Chronological Violation Records & Snapshots
                </h4>

                {(!selectedStudentForEvidence.violation_log || selectedStudentForEvidence.violation_log.length === 0) ? (
                  <div className="text-center py-8 bg-slate-950 rounded-2xl border border-slate-800 text-slate-500 text-xs">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                    No violations or security infractions were logged for this session.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedStudentForEvidence.violation_log.map((v, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-rose-400 flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Violation #{v.violation_number || idx + 1}: {v.reason}
                          </span>
                          <span className="text-slate-500 font-mono text-[11px]">
                            {new Date(v.timestamp).toLocaleTimeString()}
                          </span>
                        </div>

                        {/* High-Resolution Evidence Photo (if captured) */}
                        {v.image_snapshot ? (
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              📸 Photo Evidence Captured at Violation Second:
                            </p>
                            <div className="relative rounded-xl overflow-hidden border border-slate-800 max-h-64 bg-black">
                              <img
                                src={v.image_snapshot}
                                alt={`Violation Evidence ${idx + 1}`}
                                className="w-full h-auto object-contain"
                              />
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-500 italic">No image frame available for this entry.</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <div>
                {selectedStudentForEvidence.is_auto_submitted ? (
                  <button
                    onClick={async () => {
                      await handleRevokeStrike(selectedStudentForEvidence)
                      setSelectedStudentForEvidence(null)
                    }}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-500/40 px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Pardon False AI Detection & Re-Open Exam
                  </button>
                ) : selectedStudentForEvidence.violation_count > 0 ? (
                  <button
                    onClick={async () => {
                      await handleRevokeStrike(selectedStudentForEvidence)
                      setSelectedStudentForEvidence((prev) =>
                        prev
                          ? {
                              ...prev,
                              violation_count: Math.max(0, prev.violation_count - 1),
                            }
                          : null
                      )
                    }}
                    className="flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 px-3.5 py-2 rounded-xl text-xs font-bold transition-all"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Pardon / Revoke 1 Strike (False Alarm)
                  </button>
                ) : null}
              </div>
              <button
                onClick={() => setSelectedStudentForEvidence(null)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-colors"
              >
                Close Evidence Vault
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: Send Real-Time Warning ── */}
      {warningModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Send className="h-5 w-5 text-amber-400" />
                <h3 className="text-base font-black text-white">Send Candidate Warning</h3>
              </div>
              <button
                onClick={() => setWarningModalStudent(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              This message will flash as an urgent high-priority modal on <strong className="text-white">{warningModalStudent.name}</strong>'s exam screen.
            </p>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Quick Presets</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Please look directly into the camera.',
                  'Put your mobile phone away immediately.',
                  'No unauthorized talking or whispering.',
                  'Keep your hands on the table.',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setWarningMessage(preset)}
                    className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg transition-colors text-left"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={warningMessage}
              onChange={(e) => setWarningMessage(e.target.value)}
              placeholder="Type custom warning message..."
              className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWarningModalStudent(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSendWarning()}
                disabled={sendingAction || !warningMessage.trim()}
                className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md shadow-amber-600/20 disabled:opacity-50"
              >
                {sendingAction ? 'Dispatching...' : 'Dispatch Warning'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 3: Direct WebRTC Live Video Stream ── */}
      {liveStreamStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                </span>
                <h3 className="text-sm font-black text-white">
                  Live Video Feed • {liveStreamStudent.name} (Roll: {liveStreamStudent.roll_number})
                </h3>
              </div>
              <button
                onClick={closeLiveWebRTC}
                className="h-8 w-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center">
              <video
                ref={liveVideoRef}
                autoPlay
                playsInline
                muted={isAudioMuted}
                className="w-full h-full object-contain"
              />

              {webrtcStatus === 'connecting' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center space-y-3">
                  <LoadingSpinner text="Connecting to candidate's continuous live video & audio feed..." />
                </div>
              )}

              {webrtcStatus === 'failed' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center space-y-3 p-6 text-center">
                  <AlertTriangle className="h-10 w-10 text-amber-500" />
                  <p className="text-xs text-slate-300 max-w-sm">
                    Direct P2P live video stream connection could not be established or candidate is currently reconnecting.
                  </p>
                  <button
                    onClick={() => startLiveWebRTC(liveStreamStudent)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-lg"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry Live Video Connection
                  </button>
                </div>
              )}

              {/* In-Video Audio Controls */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                <button
                  onClick={() => setIsAudioMuted(!isAudioMuted)}
                  className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-indigo-400 transition-colors"
                >
                  {isAudioMuted ? (
                    <>
                      <VolumeX className="h-4 w-4 text-rose-400" /> Unmute Audio
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-4 w-4 text-emerald-400" /> Mute Audio
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Actions Footer */}
            <div className="p-4 bg-slate-950 flex items-center justify-between border-t border-slate-800">
              <div className="text-xs text-slate-400">
                Continuous 30 FPS live video stream running directly from candidate's webcam and microphone.
              </div>
              <button
                onClick={closeLiveWebRTC}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors"
              >
                Close Stream
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
