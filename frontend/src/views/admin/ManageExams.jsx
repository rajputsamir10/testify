"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/adminAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getErrorMessage } from '../../utils/errors'
import { BookOpenCheck, Trash2, Calendar, Clock, Building2, Video } from 'lucide-react'

function ManageExams() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  const loadExams = async () => {
    setLoading(true)
    try {
      const { data } = await adminAPI.listExams()
      setExams(Array.isArray(data) ? data : [])
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to load exams'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadExams()
  }, [])

  const onDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this exam? This action cannot be undone.')) return
    try {
      await adminAPI.deleteExam(id)
      toast.success('Exam deleted successfully')
      await loadExams()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete exam'))
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Organization Exams</h1>
          <p className="text-sm text-slate-600">Monitor and manage all assessment activities across your institution.</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#170C79]">
          <BookOpenCheck className="h-6 w-6" />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">All Exams</h2>
        </div>

        {loading ? (
          <div className="py-20">
            <LoadingSpinner text="Fetching your institution exams..." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Exam Details</th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Department & Course</th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Schedule</th>
                  <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {exams.map((exam) => (
                  <tr key={exam.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{exam.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{exam.description || 'No description'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                          <Building2 className="h-3 w-3 text-slate-400" />
                          {exam.department_name}
                        </div>
                        <p className="text-[10px] text-slate-500 ml-4.5">{exam.course_name || 'General'}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Calendar className="h-3 w-3 text-indigo-400" />
                          {formatDate(exam.start_time)}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {exam.duration_minutes} Minutes
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                        exam.is_published 
                          ? 'bg-emerald-100 text-emerald-700' 
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {exam.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {exam.is_published && (
                          <Link
                            href={`/admin/exams/${exam.id}/monitor`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                            title="Live Video Monitor"
                          >
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                            </span>
                            <Video className="h-3.5 w-3.5" />
                            Live Monitor
                          </Link>
                        )}
                        <button
                          onClick={() => onDelete(exam.id)}
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Exam"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {exams.length === 0 && (
              <div className="flex flex-col items-center py-20 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                  <BookOpenCheck className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">No exams found</h3>
                <p className="mt-1 text-xs text-slate-500">Exams created by your teachers will appear here.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default ManageExams
