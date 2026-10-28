"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { studentAPI } from '../../api/studentAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getErrorMessage } from '../../utils/errors'
import { RefreshCw } from 'lucide-react'

function formatCountdown(targetDateTime, nowDateTime) {
  const target = new Date(targetDateTime).getTime()
  const now = nowDateTime.getTime()
  const diffSeconds = Math.max(Math.floor((target - now) / 1000), 0)

  const hours = Math.floor(diffSeconds / 3600)
  const minutes = Math.floor((diffSeconds % 3600) / 60)
  const seconds = diffSeconds % 60

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return '-'
  }

  return parsed.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function AvailableExams() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [items, setItems] = useState([])
  const [now, setNow] = useState(new Date())

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)

    try {
      const { data } = await studentAPI.getAvailableExams()
      setItems(Array.isArray(data) ? data : [])
    } catch (error) {
      if (!silent) {
        toast.error(getErrorMessage(error, 'Unable to load available exams'))
      }
    } finally {
      if (!silent) setLoading(false)
      else setRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()

    // 5-second automatic background sync
    const pollId = window.setInterval(() => {
      loadData(true)
    }, 5000)

    return () => {
      window.clearInterval(pollId)
    }
  }, [])

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(new Date())
    }, 1000)

    return () => {
      window.clearInterval(timerId)
    }
  }, [])

  const onProceed = (exam) => {
    const startsAt = new Date(exam.start_time)
    const serverOffset = exam.server_time ? (new Date(exam.server_time).getTime() - Date.now()) : 0
    const effectiveNow = new Date(now.getTime() + serverOffset)
    const isUpcoming = !exam.is_started && (!Number.isNaN(startsAt.getTime()) && effectiveNow < startsAt)

    if (isUpcoming) {
      toast.info('Exam has not started yet. Please wait until the scheduled time.')
      return
    }

    router.push(`/student/exams/${exam.id}/instructions`)
  }

  if (loading) {
    return <LoadingSpinner text="Loading available exams" />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available exams</h1>
          <p className="text-sm text-slate-600">Only currently active and published exams are shown here.</p>
        </div>
        <button
          type="button"
          onClick={() => loadData(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-[#170C79]/40 hover:text-[#170C79]"
          title="Refresh exams list"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {items.map((exam) => (
          <div key={exam.id} className="card p-4">
            {(() => {
              const startsAt = new Date(exam.start_time)
              const serverOffset = exam.server_time ? (new Date(exam.server_time).getTime() - Date.now()) : 0
              const effectiveNow = new Date(now.getTime() + serverOffset)
              const isUpcoming = !exam.is_started && (!Number.isNaN(startsAt.getTime()) && effectiveNow < startsAt)

              return (
                <>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className={`chip ${isUpcoming ? 'border-amber-300 text-amber-700' : 'border-emerald-300 text-emerald-700'}`}>
                      {isUpcoming ? 'Not Started' : 'Active'}
                    </span>
                    {isUpcoming && (
                      <span className="chip">Starts in: {formatCountdown(exam.start_time, effectiveNow)}</span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{exam.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{exam.description || 'No description'}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="chip">Duration: {exam.duration_minutes} mins</span>
                    <span className="chip">Pass marks: {exam.pass_marks}</span>
                    <span className="chip">Starts: {formatDateTime(exam.start_time)}</span>
                    <span className="chip">Ends: {formatDateTime(exam.end_time)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onProceed(exam)}
                    disabled={isUpcoming}
                    className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    {isUpcoming ? 'Starts Soon' : 'View instructions'}
                  </button>
                </>
              )
            })()}
          </div>
        ))}

        {items.length === 0 && (
          <div className="card p-4">
            <p className="text-sm text-slate-500">No exam is available at the moment.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default AvailableExams
