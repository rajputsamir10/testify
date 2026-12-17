"use client"

import { useState } from 'react'
import { CheckCircle2, Loader2, X, Sparkles, Clock } from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../api/adminAPI'
import { godAPI } from '../api/godAPI'
import { getErrorMessage } from '../utils/errors'
import { useEffect } from 'react'
import Modal from './Modal'

function PlanUpgradeModal({ isOpen, onClose, currentPlan, onUpgradeSuccess }) {
  const [plans, setPlans] = useState([])
  const [isLoadingPlans, setIsLoadingPlans] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [isUpgrading, setIsUpgrading] = useState(false)
  const [paymentSessionId, setPaymentSessionId] = useState(null)
  const [requirements, setRequirements] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [showRequirementsForm, setShowRequirementsForm] = useState(false)
  const [isSubmittingRequirements, setIsSubmittingRequirements] = useState(false)
  const pendingOrderKey = 'pending_order'

  const savePendingOrder = (orderId, meta = {}) => {
    if (!orderId) return
    localStorage.setItem(pendingOrderKey, JSON.stringify({
      orderId,
      createdAt: Date.now(),
      planName: meta.planName || null,
      requestId: meta.requestId || null,
    }))
  }

  useEffect(() => {
    if (isOpen) {
      const fetchPlans = async () => {
        setIsLoadingPlans(true)
        try {
          const response = await godAPI.getPublicPlans()
          // Only show plans that are upgrades from the current plan
          const filtered = response.data.filter(p => {
            const name = p.name.toLowerCase()
            if (name === 'free') return false
            if (currentPlan === 'free') return true
            if (currentPlan === 'pro') return name === 'enterprise'
            return false
          })
          setPlans(filtered)
        } catch (error) {
          console.error('Failed to fetch plans', error)
        } finally {
          setIsLoadingPlans(false)
        }
      }
      fetchPlans()
    }
  }, [isOpen, currentPlan])

  const handleUpgrade = async () => {
    if (!selectedPlan) {
      toast.error('Please select a plan')
      return
    }

    if (selectedPlan === 'enterprise') {
      setShowRequirementsForm(true)
      return
    }

    setIsUpgrading(true)
    try {
      // 1. Get payment config and session
      const { data: config } = await adminAPI.getPaymentConfig()
      const { data: sessionData } = await adminAPI.createPaymentSession(
        selectedPlan, 
        window.location.origin + window.location.pathname
      )
      const { payment_session_id, order_id } = sessionData
      
      setPaymentSessionId(payment_session_id)
      savePendingOrder(order_id, { planName: selectedPlan })

      // 2. Initialize Cashfree
      if (!window.Cashfree) {
        toast.error("Payment SDK not loaded. Please refresh.")
        setIsUpgrading(false)
        return
      }

      const cashfree = window.Cashfree({
        mode: config.mode,
      });

      // 3. Checkout (using _self for reliable automatic redirect)
      cashfree.checkout({
        paymentSessionId: payment_session_id,
        redirectTarget: "_modal",
      });

      toast.info("Opening secure payment...")
      // Close our custom modal so only the Cashfree overlay is visible
      onClose()

    } catch (error) {
      const msg = error.response?.data?.error || error.message || 'Failed to initiate payment'
      toast.error(msg)
      setIsUpgrading(false)
      setPaymentSessionId(null)
    }
  }

  const handleSubmitRequirements = async (e) => {
    e.preventDefault()
    if (!requirements) {
      toast.error('Please describe your requirements')
      return
    }

    setIsSubmittingRequirements(true)
    try {
      await adminAPI.submitEnterpriseRequest({
        requirements,
        contact_email: contactEmail
      })
      toast.success('Your Enterprise request has been sent to the team!')
      onClose()
      setShowRequirementsForm(false)
      setRequirements('')
      setContactEmail('')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to send request'))
    } finally {
      setIsSubmittingRequirements(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-5xl">
      <div className="relative p-2">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            {showRequirementsForm ? 'Enterprise Requirements' : 'Upgrade Your Plan'}
          </h2>
          <p className="mt-2 text-slate-600">
            {showRequirementsForm 
              ? 'Tell us about your organization and specific needs for a custom plan.' 
              : 'Choose a plan that fits your organization\'s needs.'}
          </p>
        </div>

        {paymentSessionId ? (
          <div className="flex flex-col items-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-indigo-600 mb-4" />
            <p className="text-slate-600 font-medium">Please complete the payment in the secure overlay...</p>
            <button 
              onClick={() => { setPaymentSessionId(null); setIsUpgrading(false); }}
              className="mt-6 text-sm font-semibold text-indigo-600 hover:underline"
            >
              ← Back to plans
            </button>
          </div>
        ) : showRequirementsForm ? (
          <form onSubmit={handleSubmitRequirements} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                What are your organization's requirements?
              </label>
              <textarea
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Example: We need support for 5000 students, custom exam branding, and dedicated account manager..."
                className="w-full min-h-[200px] rounded-2xl border-2 border-slate-200 p-4 text-slate-900 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 transition-all outline-none"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                Preferred Contact Email (Optional)
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="your-email@institution.com"
                className="w-full rounded-2xl border-2 border-slate-200 p-4 text-slate-900 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 transition-all outline-none"
              />
              <p className="text-xs text-slate-500">We'll use your account email if left blank.</p>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowRequirementsForm(false)}
                className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-900 hover:bg-slate-50"
              >
                Back to Plans
              </button>
              <button
                type="submit"
                disabled={isSubmittingRequirements}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-8 py-3 font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:shadow-xl disabled:opacity-50"
              >
                {isSubmittingRequirements ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Request...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Submit Request
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {isLoadingPlans ? (
                <div className="col-span-full flex h-64 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                </div>
              ) : (
                plans.map((plan) => (
                  <div
                    key={plan.name}
                    onClick={() => setSelectedPlan(plan.name.toLowerCase())}
                    className={`relative flex flex-col cursor-pointer overflow-hidden rounded-2xl border-2 p-8 transition-all h-full min-h-[450px] ${
                      selectedPlan === plan.name.toLowerCase()
                        ? 'border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-600/20'
                        : plan.is_featured
                          ? 'border-indigo-200 bg-white shadow-md'
                          : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    {plan.is_featured && (
                      <div className="absolute right-0 top-0 rounded-bl-xl bg-indigo-600 px-4 py-1.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Recommended
                      </div>
                    )}

                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-3xl font-black text-slate-900 capitalize">{plan.name}</h3>
                      {selectedPlan === plan.name.toLowerCase() && (
                        <CheckCircle2 className="h-7 w-7 text-indigo-600" />
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      {plan.name.toLowerCase() === 'enterprise' ? (
                        <span className="text-4xl font-black text-slate-900 tracking-tight">Custom</span>
                      ) : (
                        <>
                          <span className="text-xl font-bold text-slate-500">₹</span>
                          <span className="text-5xl font-black text-slate-900 tracking-tight">
                            {plan.price_inr.toLocaleString('en-IN')}
                          </span>
                          <span className="text-sm font-semibold text-slate-500 ml-1">{plan.period}</span>
                        </>
                      )}
                    </div>
                    
                    <p className="mt-4 text-slate-600 leading-relaxed font-medium">{plan.description}</p>
                    {plan.name.toLowerCase() === 'enterprise' && (
                      <div className="mt-2 flex items-center gap-2 text-indigo-600 bg-indigo-50/50 p-2 rounded-lg border border-indigo-100">
                        <Clock className="h-3.5 w-3.5" />
                        <span className="text-[10px] font-bold uppercase italic tracking-tight">Activates within 4-6 hours after payment</span>
                      </div>
                    )}

                    <div className="mt-8 flex-grow">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Features</h4>
                      <ul className="space-y-4">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-indigo-600" />
                            <span className="leading-snug">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-900 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpgrade}
                disabled={!selectedPlan || isUpgrading}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-600/20 disabled:opacity-50"
              >
                {isUpgrading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {selectedPlan === 'enterprise' ? 'Request Custom Quote' : 'Upgrade Plan'}
                  </>
                )}
              </button>
            </div>
          </>
        )}

        {!isLoadingPlans && plans.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center mt-6">
            <p className="text-slate-600">Your organization is already on the highest available plan.</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

export default PlanUpgradeModal
