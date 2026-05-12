"use client"

import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  FileText,
  Gauge,
  PlayCircle,
  RefreshCw,
  Send,
  Settings,
  Shield,
  ToggleLeft,
  Users,
  XCircle,
} from 'lucide-react'
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { godAPI } from '../../api/godAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../utils/errors'
import './GodModeDashboard.css'

const SECTION_LINKS = [
  { id: 'overview', label: 'Overview', icon: Shield },
  { id: 'organizations', label: 'Organizations', icon: Users },
  { id: 'plan-history', label: 'Plan History', icon: Activity },
  { id: 'plan-settings', label: 'Plan Pricing', icon: Settings },
  { id: 'exam-sim', label: 'Exam Simulator', icon: PlayCircle },
  { id: 'anti-cheat', label: 'Anti-Cheat', icon: AlertTriangle },
  { id: 'role-tester', label: 'Role Access', icon: Users },
  { id: 'api-monitor', label: 'API Monitor', icon: Activity },
  { id: 'db-inspector', label: 'Database Inspector', icon: Database },
  { id: 'toggles', label: 'Feature Toggles', icon: ToggleLeft },
  { id: 'logs', label: 'Activity Logs', icon: FileText },
  { id: 'stress', label: 'Stress Testing', icon: Gauge },
  { id: 'bugs', label: 'Bug Reporter', icon: Bug },
  { id: 'enterprise', label: 'Enterprise Inquiries', icon: Send },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'notifications', label: 'Notifications', icon: Bell },
]

const EXAM_ACTION_OPTIONS = [
  { value: 'start', label: 'Start Simulated Exam' },
  { value: 'simulate_student_answer', label: 'Simulate Student Answer' },
  { value: 'force_timer_end', label: 'Force Timer End' },
  { value: 'force_submit', label: 'Force Submit' },
]

const ANTI_CHEAT_TRIGGERS = [
  'tab_switch',
  'browser_minimize',
  'fullscreen_exit',
  'camera_off',
  'face_not_detected',
  'multiple_faces',
  'no_person_in_frame',
  'mic_muted',
  'network_disconnect',
  'right_click',
  'copy_attempt',
  'paste_attempt',
  'keyboard_shortcut',
  'devtools_open',
]

const STRESS_SCENARIOS = [
  { value: 'users_10', label: '10 Users' },
  { value: 'users_100', label: '100 Users' },
  { value: 'requests_1000', label: '1000 Requests' },
  { value: 'concurrent_submissions', label: 'Concurrent Submissions' },
  { value: 'result_generation_load', label: 'Result Generation Load' },
]

const BUG_STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
]

const DEFAULT_SETTINGS = {
  theme: 'system',
  auto_refresh_interval: 30,
  log_retention_days: 30,
  notification_sound: true,
}

function formatDate(dateLike) {
  if (!dateLike) return 'N/A'
  const date = new Date(dateLike)
  if (Number.isNaN(date.getTime())) return 'N/A'
  return date.toLocaleDateString('en-GB')
}

function levelTone(level) {
  const lowered = String(level || '').toLowerCase()
  if (lowered === 'success') return 'success'
  if (lowered === 'warning') return 'warning'
  if (lowered === 'error') return 'error'
  return 'info'
}

function PaginationControls({ currentPage, totalItems, itemsPerPage, onPageChange }) {
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  
  if (totalPages <= 1) return null
  
  return (
    <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-slate-200">
      <button
        type="button"
        disabled={currentPage === 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="god-mode-btn p-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100"
        title="Previous page"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="text-sm font-medium text-slate-600">
        Page {currentPage} of {totalPages}
      </span>
      <button
        type="button"
        disabled={currentPage === totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="god-mode-btn p-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100"
        title="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

function SectionPanel({ id, title, subtitle, icon, children, actions }) {
  const iconNode = icon ? createElement(icon, { size: 16 }) : null

  return (
    <section id={id} className="god-mode-section-panel">
      <header className="god-mode-panel-header">
        <div className="god-mode-panel-title-wrap">
          <span className="god-mode-panel-icon-wrap">
            {iconNode}
          </span>
          <div>
            <h2 className="god-mode-panel-title">{title}</h2>
            <p className="god-mode-panel-subtitle">{subtitle}</p>
          </div>
        </div>
        {actions ? <div className="god-mode-panel-actions">{actions}</div> : null}
      </header>
      <div className="god-mode-panel-body">{children}</div>
    </section>
  )
}

function MetricCard({ label, value, hint }) {
  return (
    <article className="god-mode-metric-card">
      <p className="god-mode-metric-label">{label}</p>
      <p className="god-mode-metric-value">{value}</p>
      {hint ? <p className="god-mode-metric-hint">{hint}</p> : null}
    </article>
  )
}

function GodModeDashboard() {
  const router = useRouter()
  const { user } = useAuth()

  const [bootLoading, setBootLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [moduleBusy, setModuleBusy] = useState({})

  const [overview, setOverview] = useState(null)
  const [toggles, setToggles] = useState([])
  const [logs, setLogs] = useState([])
  const [apiReport, setApiReport] = useState(null)
  const [databaseReport, setDatabaseReport] = useState(null)
  const [stressResult, setStressResult] = useState(null)
  const [antiCheatResult, setAntiCheatResult] = useState(null)
  const [rolePreview, setRolePreview] = useState(null)
  const [examResult, setExamResult] = useState(null)
  const [notificationResult, setNotificationResult] = useState(null)
  const [bugReports, setBugReports] = useState([])
  const [organizations, setOrganizations] = useState([])
  const [organizationsCount, setOrganizationsCount] = useState(0)
  const [planChanges, setPlanChanges] = useState([])
  const [planChangesCount, setPlanChangesCount] = useState(0)
  const [planSummary, setPlanSummary] = useState(null)
  const [plans, setPlans] = useState([])
  const [planDrafts, setPlanDrafts] = useState({})
  const [enterpriseRequests, setEnterpriseRequests] = useState([])
  const [enterpriseRequestsCount, setEnterpriseRequestsCount] = useState(0)
  const [enterpriseDrafts, setEnterpriseDrafts] = useState({})
  
  // Pagination state for each section
  const [orgPage, setOrgPage] = useState(1)
  const [planHistoryPage, setPlanHistoryPage] = useState(1)
  const [logsPage, setLogsPage] = useState(1)
  const [enterprisePage, setEnterprisePage] = useState(1)
  const ITEMS_PER_PAGE = 10
  
  // Chat State
  const [activeChatReq, setActiveChatReq] = useState(null)
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const paidToastSeenRef = useRef(new Set())

  const [settingsRows, setSettingsRows] = useState([])
  const [settingsModel, setSettingsModel] = useState(DEFAULT_SETTINGS)

  const [examForm, setExamForm] = useState({
    action: 'start',
    duration_minutes: 30,
    question_count: 20,
    subject: 'General Aptitude',
    mode: 'mixed',
  })

  const [antiCheatForm, setAntiCheatForm] = useState({ trigger: 'tab_switch' })
  const [roleForm, setRoleForm] = useState({ role: 'developer' })
  const [logFilters, setLogFilters] = useState({ module: '', level: '', limit: 120 })
  const [newLogForm, setNewLogForm] = useState({ module: 'dashboard', level: 'info', message: '', details: '{}' })
  const [stressForm, setStressForm] = useState({ scenario: 'users_100' })
  const [bugForm, setBugForm] = useState({ title: '', module: 'exam_simulator', severity: 'medium', steps_to_reproduce: '' })
  const [bugDrafts, setBugDrafts] = useState({})
  const [notificationForm, setNotificationForm] = useState({ target_role: 'all', message: '' })

  const roleHome = useMemo(() => {
    if (user?.role === 'god') return '/god'
    if (user?.role === 'admin') return '/admin'
    if (user?.role === 'teacher') return '/teacher'
    if (user?.role === 'student') return '/student'
    return '/'
  }, [user?.role])

  const accessMode = overview?.access?.mode || 'full'
  const canWrite = overview?.access?.can_write !== false

  const setBusy = useCallback((key, isBusy) => {
    setModuleBusy((prev) => ({ ...prev, [key]: isBusy }))
  }, [])

  const handleApiFailure = useCallback((error, fallback) => {
    if (error?.response?.status === 403) {
      setForbidden(true)
      return true
    }
    toast.error(getErrorMessage(error, fallback))
    return false
  }, [])

  const hydrateSettings = useCallback((rows) => {
    const merged = { ...DEFAULT_SETTINGS }
    ;(Array.isArray(rows) ? rows : []).forEach((entry) => {
      merged[entry.key] = entry.value
    })
    setSettingsRows(Array.isArray(rows) ? rows : [])
    setSettingsModel({
      theme: merged.theme,
      auto_refresh_interval: Number(merged.auto_refresh_interval ?? 30),
      log_retention_days: Number(merged.log_retention_days ?? 30),
      notification_sound: Boolean(merged.notification_sound),
    })
  }, [])

  const loadOverview = useCallback(async () => {
    const { data } = await godAPI.getGodModeOverview()
    setOverview(data)
  }, [])

  const loadToggles = useCallback(async () => {
    const { data } = await godAPI.listGodModeToggles()
    setToggles(Array.isArray(data) ? data : (data?.results || []))
  }, [])

  const loadSettings = useCallback(async () => {
    const { data } = await godAPI.listGodModeSettings()
    hydrateSettings(data)
  }, [hydrateSettings])

  const loadLogs = useCallback(async (filters) => {
    const payload = {
      module: filters?.module || undefined,
      level: filters?.level || undefined,
      limit: filters?.limit || 120,
    }
    const { data } = await godAPI.listGodModeLogs(payload)
    setLogs(Array.isArray(data) ? data : (data?.results || []))
  }, [])

  const loadBugReports = useCallback(async () => {
    const { data } = await godAPI.listGodModeBugReports()
    setBugReports(Array.isArray(data) ? data : (data?.results || []))
  }, [])

  const loadOrganizations = useCallback(async (page = 1) => {
    const { data } = await godAPI.listOrganizations({ page, limit: ITEMS_PER_PAGE })
    if (data?.results) {
      setOrganizations(data.results)
      setOrganizationsCount(data.count || 0)
    } else {
      setOrganizations(Array.isArray(data) ? data : [])
      setOrganizationsCount(Array.isArray(data) ? data.length : 0)
    }
  }, [ITEMS_PER_PAGE])

  const loadPlanHistory = useCallback(async (page = 1) => {
    const [changesRes, summaryRes] = await Promise.all([
      godAPI.listPlanUpgrades({ page, limit: ITEMS_PER_PAGE }),
      godAPI.getPlanUpgradesSummary(),
    ])
    if (changesRes.data?.results) {
      setPlanChanges(changesRes.data.results)
      setPlanChangesCount(changesRes.data.count || 0)
    } else {
      setPlanChanges(Array.isArray(changesRes.data) ? changesRes.data : [])
      setPlanChangesCount(Array.isArray(changesRes.data) ? changesRes.data.length : 0)
    }
    setPlanSummary(summaryRes.data)
  }, [ITEMS_PER_PAGE])

  const loadGodPlans = useCallback(async () => {
    const { data } = await godAPI.listGodModePlans()
    setPlans(Array.isArray(data) ? data : (data?.results || []))
  }, [])

  const loadEnterpriseRequests = useCallback(async (page = 1) => {
    const { data } = await godAPI.listEnterpriseRequests({ page, limit: ITEMS_PER_PAGE })
    if (data?.results) {
      setEnterpriseRequests(data.results)
      setEnterpriseRequestsCount(data.count || 0)
    } else {
      setEnterpriseRequests(Array.isArray(data) ? data : [])
      setEnterpriseRequestsCount(Array.isArray(data) ? data.length : 0)
    }
  }, [ITEMS_PER_PAGE])

  const bootstrap = useCallback(async () => {
    setBootLoading(true)
    setForbidden(false)
    try {
      await Promise.all([
        loadOverview(),
        loadToggles(),
        loadSettings(),
        loadLogs(logFilters),
        loadBugReports(),
        loadOrganizations(1),
        loadPlanHistory(1),
        loadGodPlans(),
        loadEnterpriseRequests(1),
      ])
    } catch (error) {
      const denied = handleApiFailure(error, 'Unable to initialize God Mode dashboard')
      if (!denied) {
        setOverview(null)
      }
    } finally {
      setBootLoading(false)
    }
  }, [handleApiFailure, loadBugReports, loadLogs, loadOverview, loadSettings, loadToggles, logFilters, loadOrganizations, loadPlanHistory, loadGodPlans, loadEnterpriseRequests])

  // Silent Background Refresh (No loading UI)
  const silentRefresh = useCallback(async () => {
    try {
      await Promise.all([
        loadOverview(),
        loadToggles(),
        loadSettings(),
        loadLogs(logFilters),
        loadBugReports(),
        loadOrganizations(orgPage),
        loadPlanHistory(planHistoryPage),
        loadGodPlans(),
        loadEnterpriseRequests(enterprisePage),
      ])
    } catch (err) {
      console.error('Silent refresh failed', err)
    }
  }, [loadBugReports, loadLogs, loadOverview, loadSettings, loadToggles, logFilters, loadOrganizations, orgPage, loadPlanHistory, planHistoryPage, loadGodPlans, loadEnterpriseRequests, enterprisePage])

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  // Global 2-second Silent Refresh
  useEffect(() => {
    const interval = setInterval(() => {
      silentRefresh()
    }, 2000)
    return () => clearInterval(interval)
  }, [silentRefresh])

  const refreshModule = async (key, task, fallbackMessage) => {
    setBusy(key, true)
    try {
      await task()
    } catch (error) {
      handleApiFailure(error, fallbackMessage)
    } finally {
      setBusy(key, false)
    }
  }

  const assertWritable = () => {
    if (canWrite) {
      return true
    }
    toast.info('Read-only God Mode access: write actions are disabled.')
    return false
  }

  const runExamSimulation = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'exam',
      async () => {
        const payload = {
          ...examForm,
          duration_minutes: Number(examForm.duration_minutes),
          question_count: Number(examForm.question_count),
        }
        const { data } = await godAPI.simulateExamAction(payload)
        setExamResult(data)
        toast.success('Exam simulation action completed')
        await Promise.all([loadOverview(), loadLogs(logFilters)])
      },
      'Exam simulation failed',
    )
  }

  const runAntiCheatSimulation = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'antiCheat',
      async () => {
        const { data } = await godAPI.simulateAntiCheat(antiCheatForm)
        setAntiCheatResult(data)
        toast.success('Anti-cheat trigger simulated')
        await Promise.all([loadOverview(), loadLogs(logFilters)])
      },
      'Unable to run anti-cheat simulation',
    )
  }

  const runRoleSimulation = async () => {
    await refreshModule(
      'role',
      async () => {
        const { data } = await godAPI.simulateRoleAccess(roleForm)
        setRolePreview(data)
        toast.success('Role access preview generated')
        await loadLogs(logFilters)
      },
      'Role simulation failed',
    )
  }

  const runApiMonitor = async (runFullSuite = true) => {
    await refreshModule(
      'apiMonitor',
      async () => {
        const { data } = await godAPI.runApiMonitor({ run_full_suite: runFullSuite })
        setApiReport(data)
        toast.success(runFullSuite ? 'API monitor suite executed' : 'Loaded cached API monitor report')
        await Promise.all([loadOverview(), loadLogs(logFilters)])
      },
      'Unable to run API monitor',
    )
  }

  const loadDatabaseInspector = async () => {
    await refreshModule(
      'database',
      async () => {
        const { data } = await godAPI.getDatabaseInspector()
        setDatabaseReport(data)
        await loadLogs(logFilters)
      },
      'Unable to load database inspector',
    )
  }

  const updateToggle = async (toggleKey, nextValue) => {
    if (!assertWritable()) return

    await refreshModule(
      `toggle-${toggleKey}`,
      async () => {
        await godAPI.patchGodModeToggle(toggleKey, nextValue)
        toast.success(`Toggle '${toggleKey}' updated`)
        await Promise.all([loadToggles(), loadOverview(), loadLogs(logFilters)])
      },
      'Failed to update toggle',
    )
  }

  const fetchFilteredLogs = async () => {
    await refreshModule(
      'logs',
      async () => {
        await loadLogs(logFilters)
      },
      'Unable to load activity logs',
    )
  }

  const createManualLog = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'logsCreate',
      async () => {
        let parsedDetails = {}
        if (newLogForm.details.trim()) {
          try {
            parsedDetails = JSON.parse(newLogForm.details)
          } catch {
            toast.error('Details must be valid JSON')
            return
          }
        }

        await godAPI.createGodModeLog({
          module: newLogForm.module,
          level: newLogForm.level,
          message: newLogForm.message,
          details: parsedDetails,
        })
        setNewLogForm((prev) => ({ ...prev, message: '', details: '{}' }))
        toast.success('Manual log entry added')
        await fetchFilteredLogs()
      },
      'Could not create log entry',
    )
  }

  const exportLogsCsv = async () => {
    await refreshModule(
      'logsExport',
      async () => {
        const response = await godAPI.exportGodModeLogs({
          module: logFilters.module || undefined,
          level: logFilters.level || undefined,
          limit: logFilters.limit || 500,
        })
        const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' })
        const url = window.URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'god_mode_logs.csv'
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        window.URL.revokeObjectURL(url)
        toast.success('Logs CSV downloaded')
      },
      'Unable to export logs',
    )
  }

  const runStressSimulation = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'stress',
      async () => {
        const { data } = await godAPI.runStressTest(stressForm)
        setStressResult(data)
        toast.success('Stress test simulation complete')
        await Promise.all([loadOverview(), loadLogs(logFilters)])
      },
      'Stress test failed',
    )
  }

  // Chat Logic
  const fetchChatMessages = async (reqId) => {
    try {
      const { data } = await godAPI.listEnterpriseRequestMessages(reqId)
      setChatMessages(data)
    } catch (err) {
      console.error('Failed to fetch messages', err)
    }
  }

  useEffect(() => {
    let interval;
    if (activeChatReq) {
      fetchChatMessages(activeChatReq.id)
      interval = setInterval(() => {
        fetchChatMessages(activeChatReq.id)
      }, 2000) // Poll every 2 seconds for live chat
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [activeChatReq, fetchChatMessages])

  // Enterprise Auto-Refresh & Notifications
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const { data } = await godAPI.listEnterpriseRequests()
        
        const reqList = Array.isArray(data) ? data : (data?.results || [])
        // Check for new PAID requests to notify
        reqList.forEach((newReq) => {
          if (newReq.status !== 'PAID') return
          if (paidToastSeenRef.current.has(newReq.id)) return
          paidToastSeenRef.current.add(newReq.id)
          toast.success(`Payment Received from ${newReq.organization_name}!`, {
            duration: 10000,
            icon: '💰',
          })
          // Optional: Play sound if configured
          if (settingsModel.notification_sound) {
            const audio = new Audio('/notification.mp3')
            audio.play().catch(() => {})
          }
        })

        setEnterpriseRequests(reqList)
      } catch (err) {
        console.error('Enterprise poll failed', err)
      }
    }, 2000) // Poll every 2 seconds for real-time inquiries

    return () => clearInterval(interval)
  }, [enterpriseRequests, settingsModel.notification_sound])

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!chatInput.trim() || !activeChatReq || chatLoading || !assertWritable()) return
    
    setChatLoading(true)
    try {
      await godAPI.sendEnterpriseRequestMessage(activeChatReq.id, chatInput.trim())
      setChatInput('')
      await fetchChatMessages(activeChatReq.id)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send message'))
    } finally {
      setChatLoading(false)
    }
  }

  const createBugReport = async () => {
    await refreshModule(
      'bugsCreate',
      async () => {
        await godAPI.createGodModeBugReport(bugForm)
        setBugForm({ title: '', module: 'exam_simulator', severity: 'medium', steps_to_reproduce: '' })
        toast.success('Bug report submitted')
        await Promise.all([loadBugReports(), loadLogs(logFilters), loadOverview()])
      },
      'Unable to submit bug report',
    )
  }

  const updateBugDraft = (bugId, patch) => {
    setBugDrafts((prev) => ({
      ...prev,
      [bugId]: {
        ...(prev[bugId] || {}),
        ...patch,
      },
    }))
  }

  const patchBugReport = async (bug) => {
    if (!assertWritable()) return

    const draft = bugDrafts[bug.id] || {}
    const nextStatus = draft.status ?? bug.status
    const nextAssignee = draft.assigned_to ?? bug.assigned_to ?? ''

    const payload = {}
    if (nextStatus !== bug.status) payload.status = nextStatus
    if (nextAssignee !== (bug.assigned_to || '')) payload.assigned_to = nextAssignee || null

    if (Object.keys(payload).length === 0) {
      toast.info('No bug report changes to apply')
      return
    }

    await refreshModule(
      `bugPatch-${bug.id}`,
      async () => {
        await godAPI.patchGodModeBugReport(bug.id, payload)
        toast.success('Bug report updated')
        await Promise.all([loadBugReports(), loadLogs(logFilters), loadOverview()])
      },
      'Unable to update bug report',
    )
  }

  const saveSettings = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'settings',
      async () => {
        await godAPI.patchGodModeSettings({
          theme: settingsModel.theme,
          auto_refresh_interval: Number(settingsModel.auto_refresh_interval),
          log_retention_days: Number(settingsModel.log_retention_days),
          notification_sound: Boolean(settingsModel.notification_sound),
        })
        toast.success('God Mode settings saved')
        await Promise.all([loadSettings(), loadLogs(logFilters)])
      },
      'Failed to save settings',
    )
  }

  const safeModeReset = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'safeReset',
      async () => {
        await godAPI.patchGodModeSettings({ safe_mode_reset: true })
        toast.success('Safe mode reset applied')
        await Promise.all([loadToggles(), loadSettings(), loadOverview(), loadLogs(logFilters)])
      },
      'Safe mode reset failed',
    )
  }

  const runNotificationSimulation = async () => {
    if (!assertWritable()) return

    await refreshModule(
      'notifications',
      async () => {
        const { data } = await godAPI.simulateGodModeNotification(notificationForm)
        setNotificationResult(data)
        toast.success('Notification simulation completed')
        await Promise.all([loadOverview(), loadLogs(logFilters)])
      },
      'Notification simulation failed',
    )
  }

  const updateOrganizationPlan = async (orgId, plan) => {
    if (!assertWritable()) return

    await refreshModule(
      `orgPlan-${orgId}`,
      async () => {
        await godAPI.patchPlan(orgId, plan)
        toast.success(`Organization plan updated to ${plan}`)
        await Promise.all([loadOrganizations(orgPage), loadPlanHistory(planHistoryPage), loadOverview(), loadLogs(logFilters)])
      },
      'Failed to update organization plan',
    )
  }

  const patchPlanDetails = async (planId) => {
    if (!assertWritable()) return
    const draft = planDrafts[planId]
    if (!draft) return

    await refreshModule(
      `planPatch-${planId}`,
      async () => {
        await godAPI.patchGodModePlan(planId, draft)
        toast.success('Plan details updated')
        await loadGodPlans()
      },
      'Failed to update plan details',
    )
  }

  const updatePlanDraft = (planId, patch) => {
    setPlanDrafts((prev) => ({
      ...prev,
      [planId]: {
        ...(prev[planId] || {}),
        ...patch,
      },
    }))
  }

  const updateEnterpriseRequest = async (requestId, patch) => {
    if (!assertWritable()) return
    await refreshModule(
      `enterprise-${requestId}`,
      async () => {
        await godAPI.patchEnterpriseRequest(requestId, patch)
        toast.success(`Enterprise request updated`)
        await loadEnterpriseRequests(enterprisePage)
      },
      'Failed to update enterprise request'
    )
  }

  const updateEnterpriseRequestStatus = async (requestId, status, notes = '') => {
    await updateEnterpriseRequest(requestId, { status, admin_notes: notes })
  }

  const handleOrgPageChange = async (newPage) => {
    setOrgPage(newPage)
    await loadOrganizations(newPage)
  }

  const handlePlanHistoryPageChange = async (newPage) => {
    setPlanHistoryPage(newPage)
    await loadPlanHistory(newPage)
  }

  const handleEnterprisePageChange = async (newPage) => {
    setEnterprisePage(newPage)
    await loadEnterpriseRequests(newPage)
  }

  if (bootLoading) {
    return <LoadingSpinner text="Bootstrapping God Mode dashboard" />
  }

  if (forbidden) {
    return (
      <div className="god-mode-root">
        <div className="god-mode-access-denied">
          <AlertTriangle size={20} className="text-[#f97316]" />
          <h1>Access Restricted</h1>
          <p>
            Only super admin accounts, allowlisted developer emails, and authorized tester emails can open this panel.
          </p>
          <button type="button" className="god-mode-btn god-mode-btn-primary" onClick={() => router.push(roleHome)}>
            Return to Workspace
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="god-mode-root">
      <header className="god-mode-hero">
        <div>
          <p className="god-mode-kicker">Internal Reliability Console</p>
          <h1>GOD MODE: Feature Testing & Simulation Dashboard</h1>
          <p>
            Centralized QA command center for simulation, diagnostics, anti-cheat validation, stress profiling, and
            release confidence checks.
          </p>
        </div>
        <div className="god-mode-hero-actions">
          <button
            type="button"
            className="god-mode-btn"
            disabled={Boolean(moduleBusy.globalRefresh)}
            onClick={() => refreshModule('globalRefresh', bootstrap, 'Failed to refresh dashboard')}
          >
            <RefreshCw size={15} /> Refresh All
          </button>
          <button type="button" className="god-mode-btn god-mode-btn-primary" onClick={() => router.push(roleHome)}>
            Back to Workspace
          </button>
        </div>
      </header>

      <nav className="god-mode-nav-strip" aria-label="God Mode Sections">
        {SECTION_LINKS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`god-mode-nav-link ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {createElement(item.icon, { size: 14 })}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="god-mode-main-layout">
        <aside className="god-mode-sidebar">
          {SECTION_LINKS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`god-mode-nav-link ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {createElement(item.icon, { size: 14 })}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        <main className="god-mode-content-area">
          {activeTab === 'overview' && (
            <section id="overview" className="god-mode-overview-grid">
              <MetricCard label="Organizations" value={overview?.platform?.organizations_total ?? 0} />
              <MetricCard label="Users" value={overview?.platform?.users_total ?? 0} hint="Across all roles" />
              <MetricCard label="Active Exams" value={overview?.live_exam_status?.active_exams ?? 0} />
              <MetricCard label="Ongoing Attempts" value={overview?.live_exam_status?.ongoing_attempts ?? 0} />
              <MetricCard label="Suspicious Attempts" value={overview?.live_exam_status?.suspicious_attempts ?? 0} />
              <MetricCard label="Open Bugs" value={overview?.health?.open_bug_reports ?? 0} />
            </section>
          )}

          {activeTab === 'overview' && overview?.recent_logs && (
            <section className="god-mode-footer-strip" style={{ marginTop: '1rem' }}>
              <div>
                <p className="god-mode-footer-title">Recent System Activity</p>
                <p className="god-mode-muted">Latest events from the platform overview.</p>
              </div>
              <div className="god-mode-inline-log-list">
                {(overview?.recent_logs || []).map((entry) => (
                  <article key={entry.id} className="god-mode-inline-log-item">
                    <div className="god-mode-inline-log-head">
                      <span className={`god-mode-level-pill tone-${levelTone(entry.level)}`}>{entry.level}</span>
                      <span>{formatDate(entry.created_at)}</span>
                    </div>
                    <p>{entry.message}</p>
                    <p className="god-mode-muted-small">{entry.module} • {entry.created_by__email || 'system'}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {!canWrite ? (
            <section className="god-mode-access-note">
              Read-only mode is active for this account. Monitoring and reporting are enabled, but simulation controls and
              configuration updates are locked.
            </section>
          ) : null}

          <div className="god-mode-section-grid">
        {activeTab === 'organizations' && (
          <SectionPanel id="organizations" title="Organization Management" subtitle="Manage institutions and override plans" icon={Users}>
          <div className="god-mode-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current Plan</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr key={org.id}>
                    <td>{org.name}</td>
                    <td>{org.email}</td>
                    <td>
                      <span className={`god-mode-level-pill tone-${org.plan === 'enterprise' ? 'success' : org.plan === 'pro' ? 'warning' : 'info'}`}>
                        {org.plan}
                      </span>
                    </td>
                    <td className="text-sm font-medium">{org.plan_expires_at ? formatDate(org.plan_expires_at) : 'Forever'}</td>
                    <td>{org.is_active ? 'Active' : 'Suspended'}</td>
                    <td>
                      <div className="god-mode-table-actions">
                        <select
                          className="god-mode-mini-select"
                          value={org.plan}
                          disabled={Boolean(moduleBusy[`orgPlan-${org.id}`]) || !canWrite}
                          onChange={(e) => updateOrganizationPlan(org.id, e.target.value)}
                        >
                          <option value="free">free</option>
                          <option value="pro">pro</option>
                          <option value="enterprise">enterprise</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationControls
              currentPage={orgPage}
              totalItems={organizationsCount}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handleOrgPageChange}
            />
          </div>
          </SectionPanel>
        )}

        {activeTab === 'plan-history' && (
          <SectionPanel id="plan-history" title="Plan Change History" subtitle="Track all plan overrides and upgrades" icon={Activity}>
          {planSummary && (
            <div className="god-mode-kpi-strip">
              <span>Total Changes: {planSummary.total_changes}</span>
              <span>Upgrades: {planSummary.upgrades_total}</span>
              <span>Downgrades: {planSummary.downgrades_total}</span>
              <span>Premium Orgs: {planSummary.active_subscriptions}</span>
            </div>
          )}
          <div className="god-mode-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Change</th>
                  <th>Reason</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {planChanges.map((change) => (
                  <tr key={change.id}>
                    <td>{change.organization_name}</td>
                    <td>
                      <span className="text-slate-500">{change.old_plan}</span>
                      <ArrowUpRight size={12} className="mx-2 inline text-slate-400" />
                      <span className="font-bold">{change.new_plan}</span>
                    </td>
                    <td className="text-xs italic text-slate-500">{change.reason || '-'}</td>
                    <td>{formatDate(change.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationControls
              currentPage={planHistoryPage}
              totalItems={planChangesCount}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePlanHistoryPageChange}
            />
          </div>
        </SectionPanel>
        )}

        {activeTab === 'plan-settings' && (
          <SectionPanel id="plan-settings" title="Plan Pricing Configuration" subtitle="Define base pricing, features, and limits" icon={Settings}>
          <div className="god-mode-plan-pricing-grid">
            {plans.map((plan) => (
              <article key={plan.id} className="god-mode-plan-config-card">
                <div className="god-mode-plan-config-head">
                  <h3 className="capitalize">{plan.name}</h3>
                  <span className={`god-mode-level-pill tone-${plan.is_featured ? 'success' : 'info'}`}>
                    {plan.is_featured ? 'Featured' : 'Standard'}
                  </span>
                </div>
                <div className="god-mode-form-grid god-mode-form-grid-2">
                  <label>
                    Price (INR)
                    <input
                      type="number"
                      value={planDrafts[plan.id]?.price_inr ?? plan.price_inr}
                      onChange={(e) => updatePlanDraft(plan.id, { price_inr: e.target.value })}
                    />
                  </label>
                  <label>
                    Duration (Days)
                    <input
                      type="number"
                      value={planDrafts[plan.id]?.duration_days ?? plan.duration_days}
                      onChange={(e) => updatePlanDraft(plan.id, { duration_days: e.target.value })}
                    />
                  </label>
                </div>
                <div className="mt-4">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Enforced Limits</p>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(plan.limits || {}).map(([key, val]) => (
                      <div key={key} className="flex justify-between text-xs border-b border-slate-100 pb-1">
                        <span className="text-slate-400 capitalize">{key.replace('_', ' ')}</span>
                        <span className="font-semibold">{val === -1 ? 'Unlimited' : String(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-4 space-y-4">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Features (One per line)</span>
                    <textarea
                      className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs font-medium bg-slate-50/50"
                      rows={4}
                      value={planDrafts[plan.id]?.features?.join('\n') ?? plan.features?.join('\n')}
                      onChange={(e) => updatePlanDraft(plan.id, { features: e.target.value.split('\n') })}
                    />
                  </label>
                  
                  <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Usage & Feature Limits</p>
                    
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-3">
                        <label className="block">
                          <span className="text-[11px] font-semibold text-slate-600">Max Teachers</span>
                          <input
                            type="number"
                            className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs"
                            value={planDrafts[plan.id]?.limits?.max_teachers ?? plan.limits?.max_teachers ?? -1}
                            onChange={(e) => updatePlanDraft(plan.id, { 
                              limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), max_teachers: Number(e.target.value) } 
                            })}
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-semibold text-slate-600">Max Students</span>
                          <input
                            type="number"
                            className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs"
                            value={planDrafts[plan.id]?.limits?.max_students ?? plan.limits?.max_students ?? -1}
                            onChange={(e) => updatePlanDraft(plan.id, { 
                              limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), max_students: Number(e.target.value) } 
                            })}
                          />
                        </label>
                        <label className="block">
                          <span className="text-[11px] font-semibold text-slate-600">Max Admins</span>
                          <input
                            type="number"
                            className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs"
                            value={planDrafts[plan.id]?.limits?.max_admins ?? plan.limits?.max_admins ?? -1}
                            onChange={(e) => updatePlanDraft(plan.id, { 
                              limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), max_admins: Number(e.target.value) } 
                            })}
                          />
                        </label>
                      </div>

                      <label className="block">
                        <span className="text-[11px] font-semibold text-slate-600">Max Exams/Mo</span>
                        <input
                          type="number"
                          className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs"
                          value={planDrafts[plan.id]?.limits?.max_exams ?? plan.limits?.max_exams ?? -1}
                          onChange={(e) => updatePlanDraft(plan.id, { 
                            limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), max_exams: Number(e.target.value) } 
                          })}
                        />
                      </label>

                      <label className="block">
                        <span className="text-[11px] font-semibold text-slate-600">Anti-Cheat Level</span>
                        <select
                          className="mt-1 w-full rounded-lg border border-slate-200 p-2 text-xs"
                          value={planDrafts[plan.id]?.limits?.anti_cheat ?? plan.limits?.anti_cheat ?? 'basic'}
                          onChange={(e) => updatePlanDraft(plan.id, { 
                            limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), anti_cheat: e.target.value } 
                          })}
                        >
                          <option value="none">None</option>
                          <option value="basic">Basic Proctoring</option>
                          <option value="advanced">Advanced AI proctoring</option>
                        </select>
                      </label>

                      <div className="flex flex-wrap gap-4 pt-1">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded text-[#4a40e0]"
                            checked={planDrafts[plan.id]?.limits?.exports ?? plan.limits?.exports ?? false}
                            onChange={(e) => updatePlanDraft(plan.id, { 
                              limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), exports: e.target.checked } 
                            })}
                          />
                          <span className="text-[11px] font-medium text-slate-600">Enable Excel Export</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded text-[#4a40e0]"
                            checked={planDrafts[plan.id]?.limits?.white_label ?? plan.limits?.white_label ?? false}
                            onChange={(e) => updatePlanDraft(plan.id, { 
                              limits: { ...(planDrafts[plan.id]?.limits || plan.limits || {}), white_label: e.target.checked } 
                            })}
                          />
                          <span className="text-[11px] font-medium text-slate-600">Custom Branding</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="god-mode-form-grid god-mode-form-grid-2 mt-4">
                  <label className="god-mode-col-span-2">
                    CTA Text
                    <input
                      type="text"
                      value={planDrafts[plan.id]?.cta_text ?? plan.cta_text}
                      onChange={(e) => updatePlanDraft(plan.id, { cta_text: e.target.value })}
                    />
                  </label>
                  <label className="god-mode-checkbox">
                    <input
                      type="checkbox"
                      checked={planDrafts[plan.id]?.is_featured ?? plan.is_featured}
                      onChange={(e) => updatePlanDraft(plan.id, { is_featured: e.target.checked })}
                    />
                    <span>Featured Plan</span>
                  </label>
                </div>
                <div className="god-mode-row-actions">
                  <button
                    type="button"
                    className="god-mode-btn god-mode-btn-primary"
                    disabled={Boolean(moduleBusy[`planPatch-${plan.id}`]) || !canWrite}
                    onClick={() => patchPlanDetails(plan.id)}
                  >
                    Save {plan.name}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </SectionPanel>
        )}

        {activeTab === 'exam-sim' && (
          <SectionPanel id="exam-sim" title="Exam Flow Simulator" subtitle="Trigger lifecycle events and student answers" icon={PlayCircle}>
          <div className="god-mode-form-grid god-mode-form-grid-2">
            <label>
              Action
              <select value={examForm.action} onChange={(event) => setExamForm((prev) => ({ ...prev, action: event.target.value }))}>
                {EXAM_ACTION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Mode
              <select value={examForm.mode} onChange={(event) => setExamForm((prev) => ({ ...prev, mode: event.target.value }))}>
                <option value="mixed">Mixed</option>
                <option value="mcq">MCQ</option>
                <option value="coding">Coding</option>
              </select>
            </label>
            <label>
              Duration (minutes)
              <input
                type="number"
                min="1"
                max="240"
                value={examForm.duration_minutes}
                onChange={(event) => setExamForm((prev) => ({ ...prev, duration_minutes: event.target.value }))}
              />
            </label>
            <label>
              Question Count
              <input
                type="number"
                min="1"
                max="200"
                value={examForm.question_count}
                onChange={(event) => setExamForm((prev) => ({ ...prev, question_count: event.target.value }))}
              />
            </label>
            <label className="god-mode-col-span-2">
              Subject
              <input
                type="text"
                value={examForm.subject}
                onChange={(event) => setExamForm((prev) => ({ ...prev, subject: event.target.value }))}
              />
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.exam) || !canWrite}
              onClick={runExamSimulation}
            >
              <PlayCircle size={14} /> Execute
            </button>
          </div>
          {examResult ? (
            <div className="god-mode-result-card">
              <p className="god-mode-result-title">Latest Simulation Result</p>
              <p>{examResult.message}</p>
              <pre>{JSON.stringify(examResult.state, null, 2)}</pre>
            </div>
          ) : null}
        </SectionPanel>
        )}

        {activeTab === 'anti-cheat' && (
          <SectionPanel id="anti-cheat" title="Anti-Cheat Simulation" subtitle="Simulate student infractions and violations" icon={AlertTriangle}>
          <div className="god-mode-form-grid">
            <label>
              Trigger
              <select value={antiCheatForm.trigger} onChange={(event) => setAntiCheatForm({ trigger: event.target.value })}>
                {ANTI_CHEAT_TRIGGERS.map((trigger) => (
                  <option key={trigger} value={trigger}>
                    {trigger}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.antiCheat) || !canWrite}
              onClick={runAntiCheatSimulation}
            >
              <AlertTriangle size={14} /> Trigger Event
            </button>
          </div>
          {antiCheatResult ? (
            <div className="god-mode-result-card">
              <p className="god-mode-result-title">Detection Output</p>
              <p>
                <strong>Status:</strong> {antiCheatResult.status} | <strong>Severity:</strong> {antiCheatResult.severity}
              </p>
              <p>{antiCheatResult.suggested_action}</p>
            </div>
          ) : null}
        </SectionPanel>
        )}

        {activeTab === 'role-tester' && (
          <SectionPanel id="role-tester" title="Role Access Simulator" subtitle="Preview feature visibility by role" icon={Users}>
          <div className="god-mode-form-grid">
            <label>
              Role
              <select value={roleForm.role} onChange={(event) => setRoleForm({ role: event.target.value })}>
                <option value="god">god</option>
                <option value="developer">developer</option>
                <option value="admin">admin</option>
                <option value="teacher">teacher</option>
                <option value="student">student</option>
                <option value="guest">guest</option>
              </select>
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button type="button" className="god-mode-btn god-mode-btn-primary" disabled={Boolean(moduleBusy.role)} onClick={runRoleSimulation}>
              <Users size={14} /> Simulate Access
            </button>
          </div>
          {rolePreview ? (
            <div className="god-mode-split-list">
              <div>
                <p className="god-mode-result-title">Allowed Modules</p>
                <ul>
                  {rolePreview.allowed_modules?.map((moduleName) => (
                    <li key={moduleName}>{moduleName}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="god-mode-result-title">Blocked Modules</p>
                <ul>
                  {rolePreview.blocked_modules?.map((moduleName) => (
                    <li key={moduleName}>{moduleName}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </SectionPanel>
        )}

        {activeTab === 'api-monitor' && (
          <SectionPanel
            id="api-monitor"
            title="API Endpoint Monitor"
            subtitle="Run endpoint health probes with timing"
            icon={Activity}
          actions={(
            <>
              <button type="button" className="god-mode-btn" disabled={Boolean(moduleBusy.apiMonitor)} onClick={() => runApiMonitor(false)}>
                Cached
              </button>
              <button
                type="button"
                className="god-mode-btn god-mode-btn-primary"
                disabled={Boolean(moduleBusy.apiMonitor)}
                onClick={() => runApiMonitor(true)}
              >
                Run Suite
              </button>
            </>
          )}
        >
          {!apiReport ? (
            <p className="god-mode-muted">No API report yet. Run a suite to populate endpoint health details.</p>
          ) : (
            <>
              <div className="god-mode-kpi-strip">
                <span>Total: {apiReport.summary?.total ?? 0}</span>
                <span>Success: {apiReport.summary?.success ?? 0}</span>
                <span>Failure: {apiReport.summary?.failure ?? 0}</span>
                <span>Avg: {apiReport.summary?.average_response_time_ms ?? 0} ms</span>
              </div>
              <div className="god-mode-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Endpoint</th>
                      <th>Status</th>
                      <th>Response</th>
                      <th>Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(apiReport.checks || []).map((check) => (
                      <tr key={check.name}>
                        <td>{check.name}</td>
                        <td>
                          <span className={`god-mode-level-pill tone-${levelTone(check.status === 'success' ? 'success' : 'error')}`}>
                            {check.status}
                          </span>
                        </td>
                        <td>{check.response_time_ms} ms</td>
                        <td>{check.error || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </SectionPanel>
        )}

        {activeTab === 'db-inspector' && (
          <SectionPanel
            id="db-inspector"
            title="Database Inspector"
            subtitle="Inspect core table volumes and backup metadata"
            icon={Database}
          actions={(
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.database)}
              onClick={loadDatabaseInspector}
            >
              <RefreshCw size={14} /> Inspect
            </button>
          )}
        >
          {!databaseReport ? (
            <p className="god-mode-muted">Load inspector report to view table counts and database size.</p>
          ) : (
            <>
              <div className="god-mode-kpi-strip">
                <span>Tables: {databaseReport.table_count}</span>
                <span>Size: {databaseReport.size?.megabytes ?? 'N/A'} MB</span>
                <span>Last backup: {databaseReport.backup?.last_backup_at || 'Unknown'}</span>
                <span>Status: {databaseReport.backup?.last_backup_status || 'Unknown'}</span>
              </div>
              <div className="god-mode-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Rows</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(databaseReport.core_model_counts || []).map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td>{row.rows}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </SectionPanel>
        )}

        {activeTab === 'toggles' && (
          <SectionPanel id="toggles" title="Feature Toggles" subtitle="Runtime switches for testing and failure simulation" icon={ToggleLeft}>
          <div className="god-mode-toggle-stack">
            {toggles.map((toggle) => (
              <article key={toggle.id} className="god-mode-toggle-card">
                <div>
                  <p className="god-mode-toggle-title">{toggle.label}</p>
                  <p className="god-mode-toggle-key">{toggle.key}</p>
                  <p className="god-mode-toggle-desc">{toggle.description}</p>
                </div>
                <button
                  type="button"
                  className={`god-mode-switch ${toggle.is_enabled ? 'on' : 'off'}`}
                  disabled={Boolean(moduleBusy[`toggle-${toggle.key}`]) || !canWrite}
                  onClick={() => updateToggle(toggle.key, !toggle.is_enabled)}
                >
                  {toggle.is_enabled ? 'ON' : 'OFF'}
                </button>
              </article>
            ))}
          </div>
        </SectionPanel>
        )}

        {activeTab === 'logs' && (
          <SectionPanel
            id="logs"
            title="Activity Logs"
            subtitle="Browse, filter, export, and create event logs"
            icon={FileText}
          actions={(
            <>
              <button type="button" className="god-mode-btn" disabled={Boolean(moduleBusy.logsExport)} onClick={exportLogsCsv}>
                <Download size={14} /> Export CSV
              </button>
              <button type="button" className="god-mode-btn god-mode-btn-primary" disabled={Boolean(moduleBusy.logs)} onClick={fetchFilteredLogs}>
                <RefreshCw size={14} /> Refresh
              </button>
            </>
          )}
        >
          <div className="god-mode-form-grid god-mode-form-grid-3">
            <label>
              Module
              <input
                type="text"
                value={logFilters.module}
                onChange={(event) => setLogFilters((prev) => ({ ...prev, module: event.target.value }))}
                placeholder="api_monitor"
              />
            </label>
            <label>
              Level
              <select value={logFilters.level} onChange={(event) => setLogFilters((prev) => ({ ...prev, level: event.target.value }))}>
                <option value="">All</option>
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </label>
            <label>
              Limit
              <input
                type="number"
                min="1"
                max="1000"
                value={logFilters.limit}
                onChange={(event) => setLogFilters((prev) => ({ ...prev, limit: event.target.value }))}
              />
            </label>
          </div>

          <div className="god-mode-form-grid god-mode-form-grid-2">
            <label>
              New Log Module
              <input
                type="text"
                value={newLogForm.module}
                onChange={(event) => setNewLogForm((prev) => ({ ...prev, module: event.target.value }))}
              />
            </label>
            <label>
              New Log Level
              <select value={newLogForm.level} onChange={(event) => setNewLogForm((prev) => ({ ...prev, level: event.target.value }))}>
                <option value="info">info</option>
                <option value="success">success</option>
                <option value="warning">warning</option>
                <option value="error">error</option>
              </select>
            </label>
            <label className="god-mode-col-span-2">
              Message
              <input
                type="text"
                value={newLogForm.message}
                onChange={(event) => setNewLogForm((prev) => ({ ...prev, message: event.target.value }))}
                placeholder="Describe the event"
              />
            </label>
            <label className="god-mode-col-span-2">
              JSON Details
              <textarea
                rows="4"
                value={newLogForm.details}
                onChange={(event) => setNewLogForm((prev) => ({ ...prev, details: event.target.value }))}
              />
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.logsCreate) || !newLogForm.message.trim() || !canWrite}
              onClick={createManualLog}
            >
              <Send size={14} /> Add Log
            </button>
          </div>

          <div className="god-mode-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Module</th>
                  <th>Level</th>
                  <th>Message</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDate(entry.created_at)}</td>
                    <td>{entry.module}</td>
                    <td>
                      <span className={`god-mode-level-pill tone-${levelTone(entry.level)}`}>{entry.level}</span>
                    </td>
                    <td>{entry.message}</td>
                    <td>{entry.created_by_email || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationControls
              currentPage={logsPage}
              totalItems={logs.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setLogsPage}
            />
          </div>
        </SectionPanel>
        )}

        {activeTab === 'stress' && (
          <SectionPanel id="stress" title="Stress Testing Simulator" subtitle="Synthetic load simulation and stability verdict" icon={Gauge}>
          <div className="god-mode-form-grid">
            <label>
              Scenario
              <select value={stressForm.scenario} onChange={(event) => setStressForm({ scenario: event.target.value })}>
                {STRESS_SCENARIOS.map((scenario) => (
                  <option key={scenario.value} value={scenario.value}>
                    {scenario.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.stress) || !canWrite}
              onClick={runStressSimulation}
            >
              <Gauge size={14} /> Run Stress Test
            </button>
          </div>
          {stressResult ? (
            <>
              <div className="god-mode-kpi-strip">
                <span>Verdict: {stressResult.verdict}</span>
                <span>P50: {stressResult.metrics?.p50_ms} ms</span>
                <span>P95: {stressResult.metrics?.p95_ms} ms</span>
                <span>Error: {stressResult.metrics?.error_rate_percent}%</span>
                <span>CPU: {stressResult.metrics?.cpu_percent}%</span>
                <span>Memory: {stressResult.metrics?.memory_percent}%</span>
              </div>
              <ul className="god-mode-inline-list">
                {(stressResult.recommendations || []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
        </SectionPanel>
        )}

        {activeTab === 'bugs' && (
          <SectionPanel id="bugs" title="Bug Reporting System" subtitle="Log defects and track progress through resolution" icon={Bug}>
          <div className="god-mode-form-grid god-mode-form-grid-2">
            <label>
              Title
              <input type="text" value={bugForm.title} onChange={(event) => setBugForm((prev) => ({ ...prev, title: event.target.value }))} />
            </label>
            <label>
              Module
              <input type="text" value={bugForm.module} onChange={(event) => setBugForm((prev) => ({ ...prev, module: event.target.value }))} />
            </label>
            <label>
              Severity
              <select value={bugForm.severity} onChange={(event) => setBugForm((prev) => ({ ...prev, severity: event.target.value }))}>
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </label>
            <label className="god-mode-col-span-2">
              Steps To Reproduce
              <textarea
                rows="4"
                value={bugForm.steps_to_reproduce}
                onChange={(event) => setBugForm((prev) => ({ ...prev, steps_to_reproduce: event.target.value }))}
              />
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.bugsCreate) || !bugForm.title.trim() || !bugForm.steps_to_reproduce.trim()}
              onClick={createBugReport}
            >
              <Send size={14} /> Submit Bug
            </button>
          </div>

          <div className="god-mode-bug-stack">
            {bugReports.map((bug) => {
              const draft = bugDrafts[bug.id] || {}
              const statusValue = draft.status ?? bug.status
              const assigneeValue = draft.assigned_to ?? bug.assigned_to ?? ''

              return (
                <article key={bug.id} className="god-mode-bug-card">
                  <div className="god-mode-bug-head">
                    <div>
                      <p className="god-mode-bug-title">{bug.title}</p>
                      <p className="god-mode-bug-meta">
                        {bug.module} • {bug.severity} • opened {formatDate(bug.created_at)}
                      </p>
                    </div>
                    <span className={`god-mode-level-pill tone-${levelTone(bug.status === 'resolved' ? 'success' : bug.status === 'in_progress' ? 'warning' : 'info')}`}>
                      {bug.status}
                    </span>
                  </div>

                  <p className="god-mode-bug-steps">{bug.steps_to_reproduce}</p>

                  <div className="god-mode-form-grid god-mode-form-grid-2">
                    <label>
                      Status
                      <select value={statusValue} onChange={(event) => updateBugDraft(bug.id, { status: event.target.value })}>
                        {BUG_STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Assignee UUID
                      <input
                        type="text"
                        value={assigneeValue}
                        onChange={(event) => updateBugDraft(bug.id, { assigned_to: event.target.value })}
                        placeholder="Optional user UUID"
                      />
                    </label>
                  </div>

                  <div className="god-mode-row-actions">
                    <button
                      type="button"
                      className="god-mode-btn"
                      disabled={Boolean(moduleBusy[`bugPatch-${bug.id}`]) || !canWrite}
                      onClick={() => patchBugReport(bug)}
                    >
                      Update Bug
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </SectionPanel>
        )}

        {activeTab === 'settings' && (
          <SectionPanel
            id="settings"
            title="God Mode Settings"
            subtitle="Theme, refresh interval, retention policy, and safe reset"
            icon={Settings}
          actions={(
            <>
              <button type="button" className="god-mode-btn" disabled={Boolean(moduleBusy.safeReset) || !canWrite} onClick={safeModeReset}>
                Safe Reset
              </button>
              <button
                type="button"
                className="god-mode-btn god-mode-btn-primary"
                disabled={Boolean(moduleBusy.settings) || !canWrite}
                onClick={saveSettings}
              >
                Save Settings
              </button>
            </>
          )}
        >
          <div className="god-mode-form-grid god-mode-form-grid-2">
            <label>
              Theme
              <select value={settingsModel.theme} onChange={(event) => setSettingsModel((prev) => ({ ...prev, theme: event.target.value }))}>
                <option value="system">system</option>
                <option value="light">light</option>
                <option value="dark">dark</option>
              </select>
            </label>
            <label>
              Auto Refresh Interval (seconds)
              <input
                type="number"
                min="5"
                max="3600"
                value={settingsModel.auto_refresh_interval}
                onChange={(event) => setSettingsModel((prev) => ({ ...prev, auto_refresh_interval: event.target.value }))}
              />
            </label>
            <label>
              Log Retention Days
              <input
                type="number"
                min="1"
                max="365"
                value={settingsModel.log_retention_days}
                onChange={(event) => setSettingsModel((prev) => ({ ...prev, log_retention_days: event.target.value }))}
              />
            </label>
            <label className="god-mode-checkbox">
              <input
                type="checkbox"
                checked={Boolean(settingsModel.notification_sound)}
                onChange={(event) => setSettingsModel((prev) => ({ ...prev, notification_sound: event.target.checked }))}
              />
              <span>Enable notification sound</span>
            </label>
          </div>

          <div className="god-mode-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Value</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {settingsRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.key}</td>
                    <td>{String(row.value)}</td>
                    <td>{formatDate(row.updated_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionPanel>
        )}

        {activeTab === 'notifications' && (
          <SectionPanel id="notifications" title="Notification Simulator" subtitle="Fire controlled delivery tests by role" icon={Bell}>
          <div className="god-mode-form-grid god-mode-form-grid-2">
            <label>
              Target Role
              <select
                value={notificationForm.target_role}
                onChange={(event) => setNotificationForm((prev) => ({ ...prev, target_role: event.target.value }))}
              >
                <option value="all">all</option>
                <option value="god">god</option>
                <option value="admin">admin</option>
                <option value="teacher">teacher</option>
                <option value="student">student</option>
              </select>
            </label>
            <label className="god-mode-col-span-2">
              Message
              <textarea
                rows="3"
                value={notificationForm.message}
                onChange={(event) => setNotificationForm((prev) => ({ ...prev, message: event.target.value }))}
              />
            </label>
          </div>
          <div className="god-mode-row-actions">
            <button
              type="button"
              className="god-mode-btn god-mode-btn-primary"
              disabled={Boolean(moduleBusy.notifications) || !notificationForm.message.trim() || !canWrite}
              onClick={runNotificationSimulation}
            >
              <Send size={14} /> Send Simulation
            </button>
          </div>
          {notificationResult ? (
            <div className="god-mode-result-card">
              <p className="god-mode-result-title">Simulation Summary</p>
              <p>Sent to {notificationResult.sent_count} active users.</p>
            </div>
          ) : null}
        </SectionPanel>
        )}

        {activeTab === 'enterprise' && (
          <SectionPanel id="enterprise" title="Enterprise Custom Requests" subtitle="Review and fulfill custom requirements from large organizations" icon={Send}>
          <div className="god-mode-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Requirements</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {enterpriseRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="font-bold">{req.organization_name || req.organization}</td>
                    <td className="max-w-md whitespace-pre-wrap text-xs">{req.requirements}</td>
                    <td>{req.contact_email}</td>
                    <td>
                      <div className="flex flex-col gap-1">
                        <span className={`god-mode-level-pill tone-${
                          req.status === 'FULFILLED' ? 'success' : 
                          req.status === 'PAID' ? 'success' :
                          req.status === 'PAYMENT_PENDING' ? 'warning' :
                          req.status === 'QUOTED' ? 'info' : 
                          req.status === 'PENDING' ? 'warning' : 
                          req.status === 'NEGOTIATING' ? 'warning' :
                          req.status === 'REJECTED' ? 'error' :
                          'error'
                        }`}>
                          {req.status === 'PAYMENT_PENDING' ? 'PROCESSING...' : req.status}
                        </span>
                        {req.quoted_price && (
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold text-slate-700 font-mono">₹{req.quoted_price}</span>
                            <span className="text-[9px] font-bold text-indigo-500 uppercase">{req.duration_days || 30} Days Tenure</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="god-mode-table-actions flex-col items-start gap-2">
                        {/* Chat / Negotiate Button */}
                        {(req.status === 'QUOTED' || req.status === 'PENDING' || req.status === 'NEGOTIATING' || req.status === 'PAYMENT_PENDING') && (
                          <button 
                            className="god-mode-btn bg-slate-800 text-white hover:bg-slate-900 px-2 py-1 text-[10px] w-full flex justify-center"
                            onClick={() => setActiveChatReq(req)}
                          >
                            Chat / Negotiate
                          </button>
                        )}
                        
                        {/* Quote & Limits Stage (Always visible for God to manage) */}
                        {(req.status === 'PENDING' || req.status === 'NEGOTIATING' || req.status === 'QUOTED' || req.status === 'PAYMENT_PENDING' || req.status === 'PAID' || req.status === 'FULFILLED') && (
                          <div className="flex flex-col gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100 mt-2">
                            <div className="flex gap-2 items-center">
                              <div className="flex-1">
                                <label className="text-[9px] text-slate-500 uppercase font-bold mb-1 block">Custom Quote (INR)</label>
                                <input 
                                  type="number"
                                  placeholder="Price"
                                  className="god-mode-mini-select w-full h-8"
                                  value={enterpriseDrafts[req.id]?.quoted_price ?? req.quoted_price ?? ''}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], quoted_price: e.target.value } }))}
                                />
                              </div>
                              <button 
                                className="god-mode-btn god-mode-btn-primary px-3 h-8 text-[10px] self-end"
                                onClick={() => updateEnterpriseRequest(req.id, { 
                                  status: (req.status === 'PENDING' || req.status === 'NEGOTIATING') ? 'QUOTED' : req.status, 
                                  quoted_price: enterpriseDrafts[req.id]?.quoted_price || req.quoted_price,
                                  max_admins: parseInt(enterpriseDrafts[req.id]?.max_admins ?? req.max_admins ?? 5),
                                  max_teachers: parseInt(enterpriseDrafts[req.id]?.max_teachers ?? req.max_teachers ?? 50),
                                  max_students: parseInt(enterpriseDrafts[req.id]?.max_students ?? req.max_students ?? 500),
                                  max_exams: parseInt(enterpriseDrafts[req.id]?.max_exams ?? req.max_exams ?? 100),
                                  duration_days: parseInt(enterpriseDrafts[req.id]?.duration_days ?? req.duration_days ?? 30),
                                  custom_features: enterpriseDrafts[req.id]?.custom_features || req.custom_features || {}
                                })}
                                disabled={Boolean(moduleBusy[`enterprise-${req.id}`]) || !canWrite}
                              >
                                {req.status === 'PENDING' ? 'Send Quote' : 'Update Request'}
                              </button>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-slate-200">
                              <div className="flex flex-col">
                                <label className="text-[9px] text-slate-500 uppercase font-bold">Max Admins</label>
                                <input 
                                  type="number"
                                  className="god-mode-mini-select w-full h-7 text-[10px]"
                                  value={enterpriseDrafts[req.id]?.max_admins ?? req.max_admins ?? 5}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], max_admins: e.target.value } }))}
                                />
                              </div>
                              <div className="flex flex-col">
                                <label className="text-[9px] text-slate-500 uppercase font-bold">Max Teachers</label>
                                <input 
                                  type="number"
                                  className="god-mode-mini-select w-full h-7 text-[10px]"
                                  value={enterpriseDrafts[req.id]?.max_teachers ?? req.max_teachers ?? 50}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], max_teachers: e.target.value } }))}
                                />
                              </div>
                              <div className="flex flex-col">
                                <label className="text-[9px] text-slate-500 uppercase font-bold">Max Students</label>
                                <input 
                                  type="number"
                                  className="god-mode-mini-select w-full h-7 text-[10px]"
                                  value={enterpriseDrafts[req.id]?.max_students ?? req.max_students ?? 500}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], max_students: e.target.value } }))}
                                />
                              </div>
                              <div className="flex flex-col">
                                <label className="text-[9px] text-slate-500 uppercase font-bold">Max Exams</label>
                                <input 
                                  type="number"
                                  className="god-mode-mini-select w-full h-7 text-[10px]"
                                  value={enterpriseDrafts[req.id]?.max_exams ?? req.max_exams ?? 100}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], max_exams: e.target.value } }))}
                                />
                              </div>
                              <div className="flex flex-col">
                                <label className="text-[9px] text-slate-500 uppercase font-bold">Duration (Days)</label>
                                <input 
                                  type="number"
                                  className="god-mode-mini-select w-full h-7 text-[10px]"
                                  value={enterpriseDrafts[req.id]?.duration_days ?? req.duration_days ?? 30}
                                  onChange={(e) => setEnterpriseDrafts(prev => ({ ...prev, [req.id]: { ...prev[req.id], duration_days: e.target.value } }))}
                                />
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-200">
                              <label className="text-[9px] text-slate-500 uppercase font-bold mb-1 block">Advanced Features</label>
                              <div className="grid grid-cols-2 gap-2">
                                {[
                                  { id: 'white_label', label: 'White Label' },
                                  { id: 'api_access', label: 'API Access' },
                                  { id: 'priority_support', label: 'Priority Support' },
                                  { id: 'adv_anticheat', label: 'Advanced Anti-Cheat' }
                                ].map(feat => (
                                  <label key={feat.id} className="flex items-center gap-2 cursor-pointer group">
                                    <input 
                                      type="checkbox"
                                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3 h-3"
                                      checked={enterpriseDrafts[req.id]?.custom_features?.[feat.id] ?? req.custom_features?.[feat.id] ?? false}
                                      onChange={(e) => setEnterpriseDrafts(prev => ({ 
                                        ...prev, 
                                        [req.id]: { 
                                          ...prev[req.id], 
                                          custom_features: { 
                                            ...(prev[req.id]?.custom_features || req.custom_features || {}),
                                            [feat.id]: e.target.checked 
                                          } 
                                        } 
                                      }))}
                                    />
                                    <span className="text-[10px] text-slate-600 group-hover:text-slate-900 transition-colors">{feat.label}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Negotiation Stage */}
                        {(req.status === 'QUOTED' || req.status === 'NEGOTIATING') && (
                          <div className="flex gap-1 mt-2">
                             <p className="text-[9px] text-slate-400 italic">Waiting for Admin to accept quote...</p>
                          </div>
                        )}

                        {req.status === 'PAYMENT_PENDING' && (
                          <div className="flex flex-col gap-2 mt-2">
                            <div className="flex items-center gap-2 p-2 rounded-lg bg-indigo-50 border border-indigo-100">
                              <div className="w-3 h-3 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Admin is Paying...</p>
                            </div>
                            <button 
                              className="god-mode-btn god-mode-btn-primary bg-emerald-600 px-2 py-1 text-[10px]"
                              onClick={() => updateEnterpriseRequestStatus(req.id, 'PAID')}
                              disabled={Boolean(moduleBusy[`enterprise-${req.id}`]) || !canWrite}
                            >
                              Manual Mark as Paid
                            </button>
                          </div>
                        )}

                        {/* Final Fulfillment (Manual after 4-6h window) */}
                        {req.status === 'PAID' && (
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-1.5 text-emerald-600">
                               <CheckCircle2 size={12} />
                               <span className="text-[10px] font-bold uppercase">Payment Verified</span>
                            </div>
                            <div className="flex gap-1">
                              <button 
                                className="god-mode-btn god-mode-btn-primary bg-emerald-600 px-2 py-1 text-[10px]"
                                onClick={() => updateEnterpriseRequestStatus(req.id, 'FULFILLED')}
                                disabled={Boolean(moduleBusy[`enterprise-${req.id}`]) || !canWrite}
                              >
                                Fulfill & Activate
                              </button>
                              <button 
                                className="god-mode-btn px-2 py-1 text-[10px] border-rose-200 text-rose-600 hover:bg-rose-50"
                                onClick={() => updateEnterpriseRequestStatus(req.id, 'REJECTED')}
                                disabled={Boolean(moduleBusy[`enterprise-${req.id}`]) || !canWrite}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        )}
                        {req.status === 'FULFILLED' && (
                          <div className="flex gap-1">
                            <span className="text-[10px] font-bold text-emerald-600 italic">Plan Active</span>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {enterpriseRequests.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-slate-400 italic">No enterprise requests found.</td>
                  </tr>
                )}
              </tbody>
            </table>
            <PaginationControls
              currentPage={enterprisePage}
              totalItems={enterpriseRequestsCount}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handleEnterprisePageChange}
            />
          </div>
        </SectionPanel>
        )}
          </div>
        </main>
      </div>


      <section className="god-mode-status-bar">
        <div>
          <CheckCircle2 size={16} />
          <span>Protected backend authorization enabled ({accessMode})</span>
        </div>
        <div>
          <XCircle size={16} />
          <span>Normal admin/teacher/student accounts are denied unless allowlisted</span>
        </div>
      </section>

      {/* Chat Modal */}
      {activeChatReq && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col h-[500px] overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  Live Negotiation with {activeChatReq.organization_name || activeChatReq.organization}
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Status: <span className="font-bold text-slate-700">{activeChatReq.status}</span>
                  {activeChatReq.quoted_price && <span className="ml-2">| Quote: <span className="font-bold text-slate-900">₹{activeChatReq.quoted_price}</span></span>}
                </p>
              </div>
              <button 
                onClick={() => {
                  setActiveChatReq(null)
                  setChatMessages([])
                }} 
                className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors text-xs"
              >
                ✕
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
              {chatMessages.length === 0 && (
                <div className="text-center mt-10">
                  <p className="text-sm text-slate-400">No messages yet.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Send a message to start negotiating with the organization admin.</p>
                </div>
              )}
              {chatMessages.map((msg) => {
                const isGod = msg.sender_role === 'god';
                return (
                  <div key={msg.id} className={`flex ${isGod ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${isGod ? 'bg-slate-800 text-white rounded-tr-sm shadow-md shadow-slate-200' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm shadow-sm'}`}>
                      <p className={`text-[9px] font-bold tracking-wider mb-1 ${isGod ? 'text-slate-300' : 'text-slate-400'}`}>
                        {isGod ? 'YOU (GOD)' : 'ADMIN'} • {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed text-xs">{msg.message}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="p-3 border-t border-slate-100 bg-white">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-slate-500 focus:bg-white transition-colors"
                />
                <button 
                  type="submit" 
                  disabled={chatLoading || !chatInput.trim()}
                  className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-md shadow-slate-200 disabled:opacity-50 disabled:shadow-none transition-all active:scale-95"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default GodModeDashboard
