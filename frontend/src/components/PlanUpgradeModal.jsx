"use client"

import { useState } from 'react'
import { CheckCircle2, Loader2, X, Sparkles } from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../api/adminAPI'
import { getErrorMessage } from '../utils/errors'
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
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [isUpgrading, setIsUpgrading] = useState(false)

  const availablePlans = PLANS.filter(plan => {
    // If free plan, can upgrade to pro or enterprise
    // If pro, can only upgrade to enterprise
    if (currentPlan === 'free') return true
    if (currentPlan === 'pro') return plan.value === 'enterprise'
    return false
  })

  const handleUpgrade = async () => {
    if (!selectedPlan) {
      toast.error('Please select a plan')
      return
    }

    setIsUpgrading(true)
    try {
      await adminAPI.upgradePlan(selectedPlan)
      toast.success(`Successfully upgraded to ${selectedPlan} plan!`)
      setSelectedPlan(null)
      onClose()
      if (onUpgradeSuccess) {
        onUpgradeSuccess()
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upgrade plan'))
    } finally {
      setIsUpgrading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="relative max-w-4xl rounded-2xl bg-white p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 hover:bg-slate-100"
        >
          <X className="h-5 w-5 text-slate-500" />
        </button>

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">Upgrade Your Plan</h2>
          <p className="mt-2 text-slate-600">Choose a plan that fits your organization's needs.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {availablePlans.map((plan) => (
            <div
              key={plan.value}
              onClick={() => setSelectedPlan(plan.value)}
              className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 p-6 transition-all ${
                selectedPlan === plan.value
                  ? 'border-[#4a40e0] bg-indigo-50'
                  : 'border-slate-200 hover:border-[#4a40e0]/50'
              }`}
            >
              {selectedPlan === plan.value && (
                <div className="absolute right-4 top-4">
                  <CheckCircle2 className="h-6 w-6 text-[#4a40e0]" />
                </div>
              )}

              <h3 className="text-2xl font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-black text-slate-900">{plan.price}</span>
                <span className="text-sm font-semibold text-slate-600">{plan.period}</span>
              </div>
              <p className="mt-3 text-slate-600">{plan.desc}</p>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#4a40e0]" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {availablePlans.length === 0 && (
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
