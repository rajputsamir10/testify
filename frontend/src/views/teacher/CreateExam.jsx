"use client"

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { examAPI } from '../../api/examAPI'
import QuestionBuilder from '../../components/questions/QuestionBuilder'
import LoadingSpinner from '../../components/LoadingSpinner'
import { getErrorMessage } from '../../utils/errors'
import Pagination from '../../components/Pagination'

function toUtcISOString(localDateTimeValue) {
  if (!localDateTimeValue) {
    return ''
  }

  const parsed = new Date(localDateTimeValue)
  if (Number.isNaN(parsed.getTime())) {
    return ''
  }

  return parsed.toISOString()
}

function toLocalDateTimeInputValue(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ''
  }

  const pad = (value) => String(value).padStart(2, '0')
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  return `${year}-${month}-${day}T${hours}:${minutes}`
}

function CreateExam() {
  const [loading, setLoading] = useState(true)
  const [exams, setExams] = useState([])
  const [examsCount, setExamsCount] = useState(0)
  const [examsPage, setExamsPage] = useState(1)
  const [departments, setDepartments] = useState([])
  const [courses, setCourses] = useState([])
  const [teacherProfile, setTeacherProfile] = useState(null)
  const [step, setStep] = useState('basic')
  const [activeExam, setActiveExam] = useState(null)

  const form = useForm({
    defaultValues: {
      title: '',
      description: '',
      department: '',
      course: '',
      pass_marks: 0,
      duration_minutes: 60,
      start_time: '',
      end_time: '',
      shuffle_questions: false,
      allow_review: true,
    },
  })

  const selectedDepartment = form.watch('department')
  const watchedStartTime = form.watch('start_time')
  const nowMin = toLocalDateTimeInputValue(new Date())
  const endMin = useMemo(() => {
    if (!watchedStartTime) {
      return nowMin
    }

    const start = new Date(watchedStartTime)
    const now = new Date()
    if (Number.isNaN(start.getTime())) {
      return nowMin
    }

    return toLocalDateTimeInputValue(start > now ? start : now)
  }, [nowMin, watchedStartTime])

  const filteredCourses = useMemo(
    () => courses.filter((course) => !selectedDepartment || course.department === selectedDepartment),
    [courses, selectedDepartment],
  )

  const loadData = useCallback(async (page = examsPage) => {
    setLoading(true)
    try {
      const [{ data: examData }, { data: deptData }, { data: courseData }, { data: profileData }] = await Promise.all([
        examAPI.listTeacherExams({ page }),
        examAPI.listTeacherDepartments(),
        examAPI.listTeacherCourses(),
        examAPI.getTeacherProfile(),
      ])

      const departmentRows = Array.isArray(deptData) ? deptData : []
      const courseRows = Array.isArray(courseData) ? courseData : []
      if (examData?.results) {
        setExams(examData.results)
        setExamsCount(examData.count || 0)
      } else {
        setExams(Array.isArray(examData) ? examData : [])
        setExamsCount(Array.isArray(examData) ? examData.length : 0)
      }
      setDepartments(departmentRows)
      setCourses(courseRows)
      setTeacherProfile(profileData)

      const teacherDepartmentId = profileData?.department
      if (teacherDepartmentId && departmentRows.some((item) => item.id === teacherDepartmentId)) {
        form.setValue('department', teacherDepartmentId)
      } else if (!form.getValues('department') && departmentRows.length === 1) {
        form.setValue('department', departmentRows[0].id)
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to load exams'))
    } finally {
      setLoading(false)
    }
  }, [form, examsPage])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const selectedCourse = form.getValues('course')
    if (selectedCourse && !filteredCourses.some((course) => course.id === selectedCourse)) {
      form.setValue('course', '')
    }
  }, [filteredCourses, form])

  const activeExamStatus = useMemo(() => {
    if (!activeExam) {
      return null
    }

    const match = exams.find((exam) => exam.id === activeExam.id)
    return match || activeExam
  }, [activeExam, exams])

  const onCreateAndContinue = async (values) => {
    try {
      const now = new Date()
      const localStart = values.start_time ? new Date(values.start_time) : null
      const localEnd = values.end_time ? new Date(values.end_time) : null

      if (!localStart || Number.isNaN(localStart.getTime())) {
        form.setError('start_time', { type: 'validate', message: 'Start time is required.' })
        toast.error('Please provide a valid start time.')
        return
      }

      if (!localEnd || Number.isNaN(localEnd.getTime())) {
        form.setError('end_time', { type: 'validate', message: 'End time is required.' })
        toast.error('Please provide a valid end time.')
        return
      }

      // Only validate start_time against the past if creating a new exam OR changing start_time
      const isEditing = Boolean(activeExam)
      const originalStart = activeExam?.start_time ? new Date(activeExam.start_time).getTime() : null
      const isStartTimeChanged = !originalStart || Math.abs(localStart.getTime() - originalStart) > 60000

      const bufferMs = 10 * 60 * 1000
      if ((!isEditing || isStartTimeChanged) && localStart.getTime() < now.getTime() - bufferMs) {
        form.setError('start_time', { type: 'validate', message: 'Start time cannot be in the past.' })
        toast.error('Start time cannot be in the past.')
        return
      }

      if (localEnd <= localStart) {
        form.setError('end_time', { type: 'validate', message: 'End time must be after start time.' })
        toast.error('End time must be after start time.')
        return
      }

      if (localEnd.getTime() < now.getTime() - bufferMs) {
        form.setError('end_time', { type: 'validate', message: 'End time cannot be in the past.' })
        toast.error('End time cannot be in the past.')
        return
      }

      const startTime = toUtcISOString(values.start_time)
      const endTime = toUtcISOString(values.end_time)

      if (!startTime || !endTime) {
        toast.error('Please provide valid start and end date-time values.')
        return
      }

      const payload = {
        ...values,
        course: values.course || null,
        start_time: startTime,
        end_time: endTime,
        pass_marks: Number(values.pass_marks),
        duration_minutes: Number(values.duration_minutes),
      }

      let data
      if (activeExam) {
        const response = await examAPI.updateTeacherExam(activeExam.id, payload)
        data = response.data
        toast.success('Exam details updated.')
      } else {
        const response = await examAPI.createTeacherExam(payload)
        data = response.data
        toast.success('Exam created. Continue with questions below.')
      }

      setActiveExam(data)
      setStep('builder')
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save exam details'))
    }
  }

  const onPublish = async (id) => {
    try {
      await examAPI.publishTeacherExam(id)
      toast.success('Exam published')
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Publish failed'))
    }
  }

  const onPublishResults = async (id) => {
    try {
      await examAPI.publishTeacherResults(id)
      toast.success('Results published')
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Publish results failed'))
    }
  }

  const onDelete = async (id) => {
    try {
      await examAPI.deleteTeacherExam(id)
      toast.success('Exam deleted')
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Delete failed'))
    }
  }

  const openBuilder = (exam) => {
    setActiveExam(exam)
    setStep('builder')
  }

  const startNewExam = () => {
    const defaultDepartment =
      teacherProfile?.department ||
      (departments.length === 1 ? departments[0].id : '')

    setActiveExam(null)
    setStep('basic')
    form.reset({
      title: '',
      description: '',
      department: defaultDepartment,
      course: '',
      pass_marks: 1,
      duration_minutes: 60,
      start_time: '',
      end_time: '',
      shuffle_questions: false,
      allow_review: true,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create Exam Workflow</h1>
        <p className="text-sm text-slate-600">Step 1: basic details. Step 2: inline question builder.</p>
      </div>

      {step === 'basic' && (
        <div className="card p-4">
          <h2 className="text-lg font-bold text-slate-900">Step 1: Create exam</h2>
          <form className="mt-3 grid gap-3 md:grid-cols-2" onSubmit={form.handleSubmit(onCreateAndContinue)}>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Exam Title</label>
              <input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="e.g. Midterm Python Exam" {...form.register('title', { required: true })} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Department</label>
              <select className="rounded-xl border border-slate-200 px-3 py-2 text-sm" {...form.register('department', { required: true })}>
                <option value="">Select department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Course (Optional)</label>
              <select className="rounded-xl border border-slate-200 px-3 py-2 text-sm" {...form.register('course')}>
                <option value="">All courses in department</option>
                {filteredCourses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1 md:col-span-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Description</label>
              <textarea className="rounded-xl border border-slate-200 px-3 py-2 text-sm" rows={3} placeholder="Instructions for students" {...form.register('description')} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pass Marks</label>
              <input type="number" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Min marks to pass" {...form.register('pass_marks', { required: true })} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Duration (Mins)</label>
              <input type="number" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="Time limit" {...form.register('duration_minutes', { required: true })} />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Start Time</label>
              <input
                type="datetime-local"
                min={activeExam ? undefined : nowMin}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                {...form.register('start_time', { required: true })}
              />
              {form.formState.errors.start_time && (
                <span className="text-xs text-rose-600">{form.formState.errors.start_time.message}</span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">End Time</label>
              <input
                type="datetime-local"
                min={endMin}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                {...form.register('end_time', { required: true })}
              />
              {form.formState.errors.end_time && (
                <span className="text-xs text-rose-600">{form.formState.errors.end_time.message}</span>
              )}
            </div>

            <div className="flex flex-wrap gap-4 md:col-span-2 mt-1">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" {...form.register('shuffle_questions')} /> Shuffle questions
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" {...form.register('allow_review')} /> Allow review
              </label>
            </div>

            <button type="submit" className="rounded-xl bg-slate-900 px-6 py-2 text-sm font-bold text-white md:w-fit mt-2">
              Create & Continue
            </button>
          </form>

          {departments.length === 0 && (
            <p className="mt-3 text-xs text-rose-700">No department is linked to your teacher account or organization.</p>
          )}
        </div>
      )}

      {step === 'builder' && activeExamStatus && (
        <>
          <div className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Step 2: Build questions</h2>
                <p className="text-sm text-slate-600">
                  {activeExamStatus.title} | {activeExamStatus.department_name || 'Department'}
                  {activeExamStatus.course_name ? ` | ${activeExamStatus.course_name}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <span className="chip">{activeExamStatus.is_published ? 'Published' : 'Draft'}</span>
                <button
                  type="button"
                  onClick={() => setStep('basic')}
                  className="rounded-xl border border-blue-300 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                >
                  Edit details
                </button>
                <button
                  type="button"
                  onClick={startNewExam}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  New exam
                </button>
              </div>
            </div>
          </div>

          <QuestionBuilder
            examId={activeExamStatus.id}
            examTitle={activeExamStatus.title}
            onPublished={async () => {
              await loadData()
            }}
          />
        </>
      )}

      <div className="card p-4">
        <h2 className="text-lg font-bold text-slate-900">Existing exams</h2>

        {loading ? (
          <LoadingSpinner text="Loading exams" />
        ) : (
          <div className="mt-3 space-y-3">
            {exams.map((exam) => (
              <div key={exam.id} className="rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">{exam.title}</p>
                    <p className="text-xs text-slate-500">
                      {exam.department_name || 'Department'}
                      {exam.course_name ? ` | ${exam.course_name}` : ''}
                      {' '}| {exam.duration_minutes} mins
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="chip">{exam.is_published ? 'Published' : 'Draft'}</span>
                    {exam.is_published && (
                      <Link
                        href={`/teacher/exams/${exam.id}/monitor`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                        </span>
                        Live Monitor
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveExam(exam)
                        form.reset({
                          title: exam.title,
                          description: exam.description,
                          department: exam.department,
                          course: exam.course,
                          pass_marks: exam.pass_marks,
                          duration_minutes: exam.duration_minutes,
                          start_time: exam.start_time ? toLocalDateTimeInputValue(new Date(exam.start_time)) : '',
                          end_time: exam.end_time ? toLocalDateTimeInputValue(new Date(exam.end_time)) : '',
                          shuffle_questions: exam.shuffle_questions,
                          allow_review: exam.allow_review,
                        })
                        setStep('basic')
                      }}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openBuilder(exam)}
                      className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
                    >
                      Open Builder
                    </button>
                    {!exam.is_published && (
                      <button
                        type="button"
                        onClick={() => onPublish(exam.id)}
                        className="rounded-lg border border-teal-300 px-2 py-1 text-xs font-semibold text-teal-700"
                      >
                        Publish exam
                      </button>
                    )}
                    {exam.results_published ? (
                      <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                        ✓ Results Published
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPublishResults(exam.id)}
                        className="rounded-lg border border-blue-300 px-2 py-1 text-xs font-semibold text-blue-700"
                      >
                        Publish results
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDelete(exam.id)}
                      className="rounded-lg border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {exams.length === 0 && <p className="text-sm text-slate-500">No exams found.</p>}
            
            <Pagination
              count={examsCount}
              totalPages={Math.ceil(examsCount / 10)}
              currentPage={examsPage}
              onPageChange={(p) => {
                setExamsPage(p)
                loadData(p)
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default CreateExam
