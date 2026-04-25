"use client"

import { useState } from 'react'
import { CheckCircle2, Loader2, X, Sparkles } from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../api/adminAPI'
import { godAPI } from '../api/godAPI'
import { getErrorMessage } from '../utils/errors'
import { useEffect } from 'react'
import Modal from './Modal'

const PLANS = [
  {
    name: 'Pro',
    price: '$149',
    period: '/month',
    desc: 'For mid-sized testing centers.',
    features: ['50 Teachers', '1,000 Students', 'Unlimited Exams', 'AI Practice', 'Analytics'],
    value: 'pro',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'Pricing',
    desc: 'For large universities.',
    features: ['Unlimited Users', 'Unlimited Exams', 'White-labeling', 'Dedicated Support'],
    value: 'enterprise',
  },
]

function PlanUpgradeModal({ isOpen, onClose, currentPlan, onUpgradeSuccess }) {
  const [plans, setPlans] = useState([])
  const [isLoadingPlans, setIsLoadingPlans] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [isUpgrading, setIsUpgrading] = useState(false)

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


  const [paymentSessionId, setPaymentSessionId] = useState(null)

  const handleUpgrade = async () => {
    if (!selectedPlan) {
      toast.error('Please select a plan')
      return
    }

    setIsUpgrading(true)
    try {
      // 1. Get payment config and session
      const { data: config } = await adminAPI.getPaymentConfig()
      const { data: sessionData } = await adminAPI.createPaymentSession(selectedPlan)
      const { payment_session_id } = sessionData
      
      setPaymentSessionId(payment_session_id)

      // 2. Initialize Cashfree
      const cashfree = new window.Cashfree({
        mode: config.mode,
      });

      // 3. Embedded Checkout
      let checkoutOptions = {
        paymentSessionId: payment_session_id,
        container: document.getElementById("cashfree-payment-container"),
        onSuccess: (data) => {
          toast.success("Payment Successful!")
          setPaymentSessionId(null)
          onClose()
          if (onUpgradeSuccess) onUpgradeSuccess()
        },
        onFailure: (data) => {
          toast.error("Payment Failed: " + (data.order.errorText || "Please try again"))
          setPaymentSessionId(null)
          setIsUpgrading(false)
        },
      }

      cashfree.checkout(checkoutOptions);

    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to initiate payment'))
      setIsUpgrading(false)
      setPaymentSessionId(null)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-5xl">
      <div className="relative p-2">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">Upgrade Your Plan</h2>
          <p className="mt-2 text-slate-600">Choose a plan that fits your organization's needs.</p>
        </div>

        {paymentSessionId ? (
          <div className="flex flex-col items-center">
            <div id="cashfree-payment-container" className="w-full min-h-[400px] rounded-xl border border-slate-200 bg-white p-4 shadow-inner"></div>
            <button 
              onClick={() => { setPaymentSessionId(null); setIsUpgrading(false); }}
              className="mt-4 text-sm font-semibold text-slate-500 hover:text-slate-700"
            >
              ← Back to plans
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {isLoadingPlans ? (
                <div className="col-span-full flex h-64 items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#4a40e0]" />
                </div>
              ) : (
                plans.map((plan) => (
                  <div
                    key={plan.name}
                    onClick={() => setSelectedPlan(plan.name.toLowerCase())}
                    className={`relative flex flex-col cursor-pointer overflow-hidden rounded-2xl border-2 p-8 transition-all h-full min-h-[450px] ${
                      selectedPlan === plan.name.toLowerCase()
                        ? 'border-[#4a40e0] bg-indigo-50/30 ring-2 ring-[#4a40e0]/20'
                        : plan.is_featured
                          ? 'border-indigo-200 bg-white shadow-md'
                          : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    {plan.is_featured && (
                      <div className="absolute right-0 top-0 rounded-bl-xl bg-[#4a40e0] px-4 py-1.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Recommended
                      </div>
                    )}

                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-3xl font-black text-slate-900 capitalize">{plan.name}</h3>
                      {selectedPlan === plan.name.toLowerCase() && (
                        <CheckCircle2 className="h-7 w-7 text-[#4a40e0]" />
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl font-bold text-slate-500">₹</span>
                      <span className="text-5xl font-black text-slate-900 tracking-tight">
                        {plan.price_inr.toLocaleString('en-IN')}
                      </span>
                      <span className="text-sm font-semibold text-slate-500 ml-1">{plan.period}</span>
                    </div>
                    
                    <p className="mt-4 text-slate-600 leading-relaxed font-medium">{plan.description}</p>

                    <div className="mt-8 flex-grow">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Features</h4>
                      <ul className="space-y-4">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-[#4a40e0]" />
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
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4a40e0] to-[#702ae1] px-6 py-3 font-semibold text-white disabled:opacity-50"
              >
                {isUpgrading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Upgrade Plan
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>

        {!isLoadingPlans && plans.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-slate-600">Your organization is already on the highest available plan.</p>
          </div>
        )}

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
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4a40e0] to-[#702ae1] px-6 py-3 font-semibold text-white disabled:opacity-50"
          >
            {isUpgrading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Upgrading...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Upgrade Plan
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default PlanUpgradeModal
