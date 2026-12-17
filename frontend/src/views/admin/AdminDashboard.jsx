"use client"

import { createElement, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  BookOpenCheck,
  Building2,
  LibraryBig,
  Users2,
  ArrowUpRight,
  ArrowRight,
  Clock,
  HardDrive,
  Download,
  Key,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/adminAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import PlanUpgradeModal from '../../components/PlanUpgradeModal'
import { getErrorMessage } from '../../utils/errors'
import './AdminDashboard.css'

function StatTile({ title, value, badge, icon, orbClass, iconClass, onClick, dotClass = 'bg-slate-300' }) {
  const iconNode = icon ? createElement(icon, { className: 'h-5 w-5' }) : null

  return (
    <div 
      onClick={onClick}
      className={`group relative overflow-hidden card rounded-3xl p-4 transition-all duration-500 hover:-translate-y-1 ${onClick ? 'cursor-pointer active:scale-95' : ''}`}
    >
      <div className={`absolute -right-8 -top-8 h-32 w-32 rounded-full ${orbClass} transition-transform duration-700 group-hover:scale-150`} />
      <div className="relative z-10 mb-4 flex items-center justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-all ${iconClass}`}>
          {iconNode}
        </div>
        <span className="admin-dashboard-badge">{badge}</span>
      </div>
      <p className="text-xs font-bold uppercase tracking-widest text-[#475569]">{title}</p>
      <div className="mt-1.5 flex items-end gap-2">
        <p className="font-heading text-4xl font-black text-[#0F172A]">{value}</p>
        <span className={`mb-3 h-2 w-2 rounded-full ${dotClass}`} />
      </div>
    </div>
  )
}

function AdminDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [plan, setPlan] = useState(null)
  const [org, setOrg] = useState(null)
  const [enterpriseRequests, setEnterpriseRequests] = useState([])
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [downloadingIso, setDownloadingIso] = useState(false)
  const enterpriseToastShownRef = useRef(false)

  const handleDownloadIso = async () => {
    setDownloadingIso(true)
    try {
      const { data } = await adminAPI.downloadTestifyOS()
      if (data?.download_url) {
        toast.success('Directing to secure Testify OS download...')
        window.location.href = data.download_url
      } else {
        toast.error('Download link could not be generated. Please contact support.')
      }
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          'Failed to retrieve Testify OS download. Institutional Pro or Enterprise plan required.'
        )
      )
    } finally {
      setDownloadingIso(false)
    }
  }

  // Chat State
  const [activeChatReq, setActiveChatReq] = useState(null)
  const [chatMessages, setChatMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const pendingOrderKey = 'pending_order'
  const [pendingOrder, setPendingOrder] = useState(null)

  const isPendingOrderValid = (pending) => {
    if (!pending?.orderId || !pending?.createdAt) return false
    return (Date.now() - pending.createdAt) < 30 * 60 * 1000
  }

  const savePendingOrder = (orderId, meta = {}) => {
    if (!orderId) return
    const payload = {
      orderId,
      createdAt: Date.now(),
      planName: meta.planName || null,
      requestId: meta.requestId || null,
    }
    localStorage.setItem(pendingOrderKey, JSON.stringify(payload))
    setPendingOrder(payload)
  }

  const loadPendingOrder = () => {
    try {
      const raw = localStorage.getItem(pendingOrderKey)
      if (!raw) return null
      const parsed = JSON.parse(raw)
      if (!parsed?.orderId || !parsed?.createdAt) return null
      return parsed
    } catch {
      return null
    }
  }

  const clearPendingOrder = () => {
    localStorage.removeItem(pendingOrderKey)
    setPendingOrder(null)
  }

  useEffect(() => {
    const pending = loadPendingOrder()
    if (isPendingOrderValid(pending)) {
      setPendingOrder(pending)
      if (pending.planName === 'enterprise' && pending.requestId) {
        setPayingRequestId(pending.requestId)
        setPendingOrderId(pending.orderId)
      }
    } else if (pending) {
      clearPendingOrder()
    }
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [{ data: statsData }, { data: planData }, { data: orgData }, { data: entReqs }] = await Promise.all([
        adminAPI.getOrganizationStats(),
        adminAPI.getOrganizationPlan(),
        adminAPI.getOrganization(),
        adminAPI.listEnterpriseRequests(),
      ])

      setStats(statsData)
      setPlan(planData)
      setOrg(orgData)
      
      const reqList = Array.isArray(entReqs) ? entReqs : (entReqs?.results || []);
      setEnterpriseRequests(reqList)
      if (planData.plan === 'enterprise') {
        enterpriseToastShownRef.current = true
      }

      // Verify only user-initiated pending orders (avoid auto-upgrading on refresh)
      if (planData.plan === 'free') {
        const pending = pendingOrder || loadPendingOrder()
        if (isPendingOrderValid(pending) && pending?.orderId && pending?.planName !== 'enterprise') {
          console.log('Verifying pending order...', pending.orderId)
          try {
            const { data: vData } = await adminAPI.verifyPayment(pending.orderId)
            if (vData.status === 'SUCCESS') {
              const { data: newPlan } = await adminAPI.getOrganizationPlan()
              setPlan(newPlan)
              if (newPlan.plan !== 'free') {
                toast.success(`Plan upgraded to ${newPlan.plan}!`)
              }
              clearPendingOrder()
            } else if (vData.status === 'FAILED') {
              clearPendingOrder()
            }
          } catch (vErr) {
            console.error('Pending order verification failed:', vErr)
          }
        }
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to load admin dashboard'))
    } finally {
      setLoading(false)
    }
  }

  const verifyPayment = async (orderId) => {
    if (isVerifying || !orderId) return
    setIsVerifying(true)
    try {
      const { data } = await adminAPI.verifyPayment(orderId)
      if (data.status === 'SUCCESS') {
        if (!enterpriseToastShownRef.current) {
          toast.success(`Payment verified! Your ${data.plan} plan is now active.`)
          enterpriseToastShownRef.current = true
        }
        setPayingRequestId(null)
        setPendingOrderId(null)
        clearPendingOrder()
        // Refresh local data immediately
        const [planRes, entRes] = await Promise.all([
          adminAPI.getPlanConfig(),
          adminAPI.getEnterpriseRequests()
        ])
        setPlan(planRes.data)
        setEnterpriseRequests(Array.isArray(entRes.data) ? entRes.data : (entRes.data?.results || []))
        
        // Clean URL
        const url = new URL(window.location)
        url.searchParams.delete('order_id')
        window.history.replaceState({}, '', url)
      } else if (data.status === 'FAILED') {
        toast.error("Payment verification failed or cancelled.")
        setPayingRequestId(null)
        setPendingOrderId(null)
        clearPendingOrder()
      }
    } catch (error) {
      console.error('Verification error', error)
      // On real error (like 500), we don't clear pendingOrderId 
      // so it can retry in the loop. 
    } finally {
      setIsVerifying(false)
    }
  }

  useEffect(() => {
    const checkPaymentStatus = async () => {
      const urlParams = new URLSearchParams(window.location.search)
      const orderId = urlParams.get('order_id')
      
      if (orderId) {
        savePendingOrder(orderId, { planName: 'pro' })
        setLoading(true)
        const toastId = toast.loading('Verifying your upgrade...')
        try {
          const { data } = await adminAPI.verifyPayment(orderId)
          if (data.status === 'SUCCESS') {
            toast.update(toastId, { 
              render: 'Plan upgraded successfully!', 
              type: 'success', 
              isLoading: false,
              autoClose: 3000 
            })
            // Remove order_id from URL without reloading
            window.history.replaceState({}, document.title, window.location.pathname)
            clearPendingOrder()
            
            // Add a small delay to ensure backend has fully committed the plan change
            setTimeout(async () => {
              await loadData()
            }, 1500)
          } else {
            toast.update(toastId, { 
              render: `Payment ${data.status.toLowerCase()}: ${data.details || 'Awaiting confirmation'}`, 
              type: 'info', 
              isLoading: false,
              autoClose: 3000 
            })
            // If it's still pending/active, we don't clear the URL yet 
            // so the next refresh or the auto-verify loop can catch it.
            loadData()
          }
        } catch (error) {
          toast.update(toastId, { 
            render: getErrorMessage(error, 'Payment verification failed'), 
            type: 'error', 
            isLoading: false,
            autoClose: 3000 
          })
          setLoading(false)
        }
      } else {
        loadData()
      }
    }

    checkPaymentStatus()
  }, [])

  const handleUpgradeSuccess = () => {
    toast.info('Syncing your new plan features...', { autoClose: 2000 })
    // Small delay for database consistency
    setTimeout(() => {
      loadData()
    }, 1500)
  }

  const [payingRequestId, setPayingRequestId] = useState(null)
  const [pendingOrderId, setPendingOrderId] = useState(null)

  // Aggressive verification loop for in-flight payments
  useEffect(() => {
    let interval;
    if (pendingOrderId) {
      interval = setInterval(() => {
        if (!isVerifying) {
          verifyPayment(pendingOrderId)
        }
      }, 1500) // 1.5s polling is safer for network latency
    }
    return () => clearInterval(interval)
  }, [pendingOrderId])

  const handlePayCustomQuote = async (req) => {
    if (payingRequestId) return // Prevent double-initiating
    enterpriseToastShownRef.current = false // Reset toast flag for new payment
    setPayingRequestId(req.id)
    setLoading(true)
    
    try {
      // 1. Get payment config and session
      const { data: config } = await adminAPI.getPaymentConfig()
      const { data: sessionData } = await adminAPI.createPaymentSession(
        'enterprise', 
        window.location.origin + window.location.pathname,
        req.id
      )
      const { payment_session_id, order_id } = sessionData
      setPendingOrderId(order_id)
      savePendingOrder(order_id, { planName: 'enterprise', requestId: req.id })

      // 2. Initialize Cashfree
      if (!window.Cashfree) {
        toast.error("Payment SDK not loaded. Please refresh.")
        setPayingRequestId(null)
        setPendingOrderId(null)
        setLoading(false)
        return
      }

      const cashfree = window.Cashfree({
        mode: config.mode,
      });

      // 3. Checkout
      cashfree.checkout({
        paymentSessionId: payment_session_id,
        redirectTarget: "_modal",
        onModalClose: () => {
          // Don't clear pendingOrderId here, let the loop verify it!
          setLoading(false)
        }
      });

      toast.info("Opening secure payment for your Enterprise quote...")
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to initiate payment'))
      setPayingRequestId(null) 
      setPendingOrderId(null)
    } finally {
      setLoading(false)
    }
  }

  const handleCancelRequest = async (id) => {
    if (!window.confirm('Are you sure you want to withdraw this enterprise request?')) return
    setLoading(true)
    try {
      await adminAPI.cancelEnterpriseRequest(id)
      toast.success('Enterprise request withdrawn')
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to cancel request'))
    } finally {
      setLoading(false)
    }
  }

  // Chat Logic
  const fetchChatMessages = async (reqId) => {
    try {
      const { data } = await adminAPI.listEnterpriseRequestMessages(reqId)
      setChatMessages(data)
    } catch (err) {
      console.error('Failed to fetch messages', err)
    }
  }

  // Global Silent Refresh for Admin Dashboard
  useEffect(() => {
    if (plan?.plan === 'enterprise') {
      enterpriseToastShownRef.current = true
    }
    const interval = setInterval(async () => {
      const { data: entData } = await adminAPI.getEnterpriseRequests();
      const reqList = Array.isArray(entData) ? entData : (entData?.results || []);
      setEnterpriseRequests(reqList);
      
      // Sync active chat request status if open
      if (activeChatReq) {
        const updated = reqList.find(r => r.id === activeChatReq.id);
        if (updated && updated.status !== activeChatReq.status) {
          setActiveChatReq(updated);
        }
      }

      const { data: planData } = await adminAPI.getPlanConfig();
      setPlan(planData);
    }, 2000);
    return () => clearInterval(interval);
  }, [activeChatReq]);

  // Chat Logic (Synced to 2s)
  useEffect(() => {
    let interval;
    if (activeChatReq) {
      fetchChatMessages(activeChatReq.id)
      interval = setInterval(() => {
        fetchChatMessages(activeChatReq.id)
      }, 2000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [activeChatReq])

  // Enterprise Plan Refresh Logic (Synced to 2s)
  useEffect(() => {
    let interval;
    const hasActiveProcess = enterpriseRequests.some(r => r.status === 'PAID' || r.status === 'FULFILLED');
    const isNotEnterprise = plan?.plan !== 'enterprise';

    if (hasActiveProcess && isNotEnterprise) {
      interval = setInterval(async () => {
        const [planRes, entRes] = await Promise.all([
          adminAPI.getPlanConfig(),
          adminAPI.getEnterpriseRequests()
        ]);
        
        setPlan(planRes.data);
        setEnterpriseRequests(Array.isArray(entRes.data) ? entRes.data : (entRes.data?.results || []));

        if (planRes.data.plan === 'enterprise') {
          if (!enterpriseToastShownRef.current) {
            toast.success('Your Enterprise Plan is now active!', { icon: '🚀' })
            enterpriseToastShownRef.current = true
          }
          clearInterval(interval)
        }
      }, 2000); 
    }

    return () => {
      if (interval) clearInterval(interval);
    }
  }, [enterpriseRequests, plan])

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!chatInput.trim() || !activeChatReq || chatLoading) return
    
    setChatLoading(true)
    try {
      await adminAPI.sendEnterpriseRequestMessage(activeChatReq.id, chatInput.trim())
      setChatInput('')
      await fetchChatMessages(activeChatReq.id)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send message'))
    } finally {
      setChatLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading organization dashboard" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization dashboard</h1>
        <p className="text-sm text-slate-600">Overview of your institution operations and account limits.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatTile
          title="Users"
          value={stats?.users_total || 0}
          badge="People"
          icon={Users2}
          orbClass="bg-[#170C79]/5"
          iconClass="bg-indigo-50 text-[#170C79] group-hover:bg-[#170C79] group-hover:text-white"
          onClick={() => router.push('/admin/users')}
        />
        <StatTile
          title="Departments"
          value={stats?.departments_total || 0}
          badge="Structure"
          icon={Building2}
          orbClass="bg-sky-500/10"
          iconClass="bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white"
          dotClass="bg-sky-500"
          onClick={() => router.push('/admin/departments')}
        />
        <StatTile
          title="Courses"
          value={stats?.courses_total || 0}
          badge="Catalog"
          icon={LibraryBig}
          orbClass="bg-[#56B6C6]/5"
          iconClass="bg-purple-50 text-[#56B6C6] group-hover:bg-[#56B6C6] group-hover:text-white"
          dotClass="bg-[#56B6C6]"
          onClick={() => router.push('/admin/courses')}
        />
        <StatTile
          title="Exams"
          value={stats?.exams_total || 0}
          badge="Assessment"
          icon={BookOpenCheck}
          orbClass="bg-emerald-500/10"
          iconClass="bg-emerald-50 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white"
          dotClass="bg-emerald-500"
          onClick={() => router.push('/admin/exams')}
        />
      </div>

      {/* Testify OS & Lab Station Quick Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0c1626]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
            <HardDrive className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Testify OS Bare-Metal Kiosk & Station Sentry
              </h3>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
                x86_64 ISO
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Download the secure bootable lab kiosk ISO appliance and manage today&apos;s rolling station authorization key.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadIso}
            disabled={downloadingIso}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-50"
          >
            <Download className={`h-3.5 w-3.5 ${downloadingIso ? 'animate-bounce' : ''}`} />
            {downloadingIso ? 'Generating Link...' : 'Download ISO (x86_64)'}
          </button>

          <button
            onClick={() => router.push('/admin/organization')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Key className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400" />
            Station Keys
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 items-start">
        <div className="lg:col-span-1 h-fit group relative overflow-hidden card rounded-[1.8rem] p-4 transition-all duration-500 hover:-translate-y-1">
          <div className="absolute -right-6 -bottom-8 h-28 w-28 rounded-full bg-[#170C79]/5 transition-transform duration-700 group-hover:scale-150" />
          <div className="relative z-10 flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Organization Details</h2>
              <div className="flex gap-2">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg bg-indigo-50 text-[#170C79] border border-indigo-100">
                  {plan?.plan || 'free'}
                </span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${plan?.is_active ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                  {plan?.is_active ? 'Active' : 'Suspended'}
                </span>
              </div>
            </div>
            
            <div className="mt-3 flex items-center gap-3">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-800 truncate">{org?.name}</p>
                <p className="text-xs text-slate-500 truncate">{org?.email}</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
              <div>
                {plan?.plan_expires_at && (
                  <p className="text-[10px] font-bold text-amber-600 uppercase tracking-tight">
                    Expires: {new Date(plan.plan_expires_at).toLocaleDateString('en-GB')}
                  </p>
                )}
                {plan?.plan === 'enterprise' && !plan?.plan_expires_at && (
                  <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-tight">
                    Lifetime Tenure
                  </p>
                )}
              </div>
              
              {plan?.plan !== 'enterprise' && (
                <button
                  onClick={() => setIsUpgradeModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-slate-800"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Upgrade
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 group relative overflow-hidden card rounded-[1.8rem] p-5 transition-all duration-500 hover:-translate-y-1">
          <div className="absolute -left-10 -top-10 h-36 w-36 rounded-full bg-emerald-500/10 transition-transform duration-700 group-hover:scale-150" />
          <div className="relative z-10">
            <h2 className="text-lg font-bold text-slate-900">Enterprise Inquiries</h2>
            <div className="mt-3 space-y-3">
              {enterpriseRequests.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No custom requests yet.</p>
              ) : (
                enterpriseRequests.map((req) => {
                  const hasPendingEnterpriseOrder = isPendingOrderValid(pendingOrder)
                    && pendingOrder?.planName === 'enterprise'
                    && pendingOrder?.requestId === req.id
                    && req.status === 'PAYMENT_PENDING'
                  const showActivationNote = req.status === 'PAID'
                  const showActions = !['PAID', 'FULFILLED', 'CANCELLED', 'REJECTED'].includes(req.status)
                  const isPaymentPending = req.status === 'PAYMENT_PENDING'
                  const showPayButtons = showActions && !hasPendingEnterpriseOrder && (!isPaymentPending || payingRequestId !== req.id)
                  return (
                  <div key={req.id} className="rounded-xl border border-slate-200 p-3 bg-white/50 backdrop-blur-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Status</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${
                            req.status === 'FULFILLED' ? 'bg-emerald-100 text-emerald-700' :
                            req.status === 'PAID' ? 'bg-indigo-100 text-indigo-700' :
                            req.status === 'PAYMENT_PENDING' ? 'bg-amber-100 text-amber-700 animate-pulse' :
                            req.status === 'QUOTED' ? 'bg-indigo-100 text-indigo-700' :
                            req.status === 'REJECTED' ? 'bg-rose-100 text-rose-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {req.status === 'PAYMENT_PENDING' ? 'PROCESSING...' : req.status}
                          </span>
                        </div>
                        {req.quoted_price && (
                          <div className="text-right">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Enterprise Quote</p>
                            <p className="text-sm font-black text-slate-900 mt-1">₹{req.quoted_price}</p>
                            <div className="flex items-center justify-end gap-1.5 mt-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-tight">Tenure: {req.duration_days || 30} Days</p>
                            </div>
                          </div>
                        )}
                      </div>
                    {showActivationNote && (
                      <div className="mt-3">
                        <div className="mb-2 p-2 rounded-lg bg-slate-50 border border-slate-100 flex items-center gap-2">
                           <Clock size={12} className="text-slate-400" />
                           <p className="text-[9px] text-slate-500 leading-tight italic">
                             Plan activates within 4-6 hours after payment for environment setup.
                           </p>
                        </div>
                      </div>
                    )}

                    {showActions && (
                      <div className="mt-3">
                        {showPayButtons ? (
                          <div className="flex gap-2">
                            <button 
                              onClick={() => setActiveChatReq(req)}
                              className="flex-1 py-2 bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold rounded-lg transition-all"
                            >
                              Chat / Negotiate
                            </button>
                            {(req.status === 'PAYMENT_PENDING' || req.status === 'QUOTED') && (
                              <button 
                                onClick={() => handlePayCustomQuote(req)}
                                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg transition-all shadow-md shadow-indigo-200"
                              >
                                Accept & Pay
                              </button>
                            )}
                            <button 
                              onClick={() => handleCancelRequest(req.id)}
                              className={`py-2 px-3 border border-rose-200 text-rose-600 hover:bg-rose-50 text-[10px] font-bold rounded-lg transition-all ${req.status === 'PENDING' ? 'w-full' : ''}`}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : isPaymentPending && payingRequestId === req.id && (
                          <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
                              <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Verifying Payment Status...</p>
                            </div>
                            <button 
                              onClick={() => setPayingRequestId(null)}
                              className="text-[9px] font-black text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
                            >
                              Try again?
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )})
              )}
            </div>
          </div>
        </div>
      </div>

      <PlanUpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        currentPlan={plan?.plan || 'free'}
        onUpgradeSuccess={handleUpgradeSuccess}
      />

      {/* Chat Modal */}
      {activeChatReq && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col h-[500px] overflow-hidden border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  Live Negotiation
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Status: <span className="font-bold text-slate-700">{activeChatReq.status}</span>
                  {activeChatReq.quoted_price && <span className="ml-2">| Quote: <span className="font-bold text-slate-900">₹{activeChatReq.quoted_price}</span></span>}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {(activeChatReq.status === 'QUOTED' || activeChatReq.status === 'PAYMENT_PENDING') && 
                 plan?.plan !== 'enterprise' && (
                  <button 
                    onClick={() => handlePayCustomQuote(activeChatReq)}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold rounded-lg transition-all shadow-md shadow-indigo-100"
                  >
                    Accept & Pay
                  </button>
                )}
                <button 
                  onClick={() => {
                    setActiveChatReq(null)
                    setChatMessages([])
                  }} 
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
              {/* Bespoke Plan Summary (Shown to Admin before payment) */}
              {activeChatReq.quoted_price && (
                <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 shadow-sm">
                  <h4 className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                    Proposed Bespoke Plan Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-50 shadow-sm">
                      <p className="text-[8px] text-slate-400 uppercase font-bold tracking-tight">Plan Tenure</p>
                      <p className="text-[12px] font-black text-slate-900">{activeChatReq.duration_days || 30} Days</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-50 shadow-sm">
                      <p className="text-[8px] text-slate-400 uppercase font-bold tracking-tight">Admin Slots</p>
                      <p className="text-[12px] font-black text-slate-900">{activeChatReq.max_admins}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-50 shadow-sm">
                      <p className="text-[8px] text-slate-400 uppercase font-bold tracking-tight">Teacher Slots</p>
                      <p className="text-[12px] font-black text-slate-900">{activeChatReq.max_teachers}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-indigo-50 shadow-sm">
                      <p className="text-[8px] text-slate-400 uppercase font-bold tracking-tight">Student Slots</p>
                      <p className="text-[12px] font-black text-slate-900">{activeChatReq.max_students}</p>
                    </div>
                  </div>
                </div>
              )}
              {chatMessages.length === 0 && (
                <div className="text-center mt-10">
                  <p className="text-sm text-slate-400">No messages yet.</p>
                  <p className="text-xs text-slate-400 mt-1">Send a message to start negotiating with the God team.</p>
                </div>
              )}
              {chatMessages.map((msg) => {
                const isAdmin = msg.sender_role === 'admin';
                return (
                  <div key={msg.id} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${isAdmin ? 'bg-indigo-600 text-white rounded-tr-sm shadow-md shadow-indigo-200' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-sm shadow-sm'}`}>
                      <p className={`text-[10px] font-bold tracking-wider mb-1 ${isAdmin ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {isAdmin ? 'YOU' : 'GOD TEAM'} • {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {(activeChatReq.status === 'PAID' || activeChatReq.status === 'FULFILLED') ? (
              <div className="p-4 bg-emerald-50 text-center border-t border-emerald-100">
                <div className="flex items-center justify-center gap-2 text-emerald-700 text-sm font-bold">
                  <CheckCircle2 size={16} /> Payment Received!
                </div>
                <p className="text-[10px] text-emerald-600 mt-1">
                  Our team is now finalizing your custom environment. 
                  Expected activation: <span className="font-bold">4-6 hours</span>.
                </p>
              </div>
            ) : (
              <div className="p-4 border-t border-slate-100 bg-white">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                  />
                  <button 
                    type="submit" 
                    disabled={chatLoading || !chatInput.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-md shadow-indigo-200 disabled:opacity-50 disabled:shadow-none transition-all active:scale-95"
                  >
                    Send
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
