"use client"

import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/adminAPI'
import { authAPI } from '../../api/authAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import { Building2, Pencil, UserRoundCog, Save, X } from 'lucide-react'
import {
  AccountDetailsCard,
  AppearanceCard,
  ProfileDetailField,
  ProfileDetailsGrid,
  ProfilePageHeader,
  ProfileRoleBadge,
  ProfileTwoColumnLayout,
  SecurityCard,
} from '../../components/profile/ProfileCards'
import { getErrorMessage } from '../../utils/errors'
import Modal from '../../components/Modal'

function OrganizationSettings() {
  const [loading, setLoading] = useState(true)
  const [meta, setMeta] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [isEditingOrg, setIsEditingOrg] = useState(false)

  // 2FA States
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false)
  const [qrCode, setQrCode] = useState(null)
  const [verificationToken, setVerificationToken] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  const [isDisableModalOpen, setIsDisableModalOpen] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isDisabling, setIsDisabling] = useState(false)

  const orgForm = useForm({
    defaultValues: {
      name: '',
      email: '',
    },
  })

  const profileForm = useForm({
    defaultValues: {
      full_name: '',
      email: '',
    }
  })

  const passwordForm = useForm({
    defaultValues: {
      old_password: '',
      new_password: '',
    },
  })

  const newPasswordValue = passwordForm.watch('new_password') || ''
  const strengthScore = [
    newPasswordValue.length >= 8,
    /[A-Z]/.test(newPasswordValue) && /[a-z]/.test(newPasswordValue),
    /\d/.test(newPasswordValue) || /[^A-Za-z0-9]/.test(newPasswordValue),
  ].filter(Boolean).length
  const strengthLabel = ['Weak', 'Medium', 'Strong'][Math.max(0, strengthScore - 1)] || 'Weak'

  const roleLabel = (profile?.role || 'admin')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [{ data: org }, { data: plan }, { data: me }] = await Promise.all([
        adminAPI.getOrganization(),
        adminAPI.getOrganizationPlan(),
        authAPI.me(),
      ])

      setMeta(plan)
      setProfile(me)
      orgForm.reset({
        name: org.name || '',
        email: org.email || '',
      })
      profileForm.reset({
        full_name: me.full_name || '',
        email: me.email || '',
      })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to load organization settings'))
    } finally {
      setLoading(false)
    }
  }, [orgForm, profileForm])

  useEffect(() => {
    loadData()
  }, [loadData])

  const onSubmitOrg = async (values) => {
    try {
      await adminAPI.updateOrganization(values)
      toast.success('Organization updated')
      setIsEditingOrg(false)
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update organization'))
    }
  }

  const onSubmitProfile = async (values) => {
    try {
      await authAPI.updateProfile(values)
      toast.success('Profile updated')
      setIsEditingProfile(false)
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile'))
    }
  }

  const onTwoFactorToggle = async () => {
    if (profile?.two_factor_enabled) {
      setConfirmPassword('')
      setIsDisableModalOpen(true)
    } else {
      try {
        const { data } = await authAPI.setup2FA()
        setQrCode(data.qr_code)
        setIs2FAModalOpen(true)
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to initiate 2FA setup'))
      }
    }
  }

  const onConfirmDisable2FA = async () => {
    if (!confirmPassword) return
    setIsDisabling(true)
    try {
      await authAPI.disable2FA({ password: confirmPassword })
      toast.success('2FA disabled successfully')
      setIsDisableModalOpen(false)
      loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to disable 2FA'))
    } finally {
      setIsDisabling(false)
    }
  }

  const onVerify2FA = async () => {
    if (!verificationToken) return
    setIsVerifying(true)
    try {
      await authAPI.verify2FA({ token: verificationToken })
      toast.success('2FA activated successfully!')
      setIs2FAModalOpen(false)
      setVerificationToken('')
      loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid verification code'))
    } finally {
      setIsVerifying(false)
    }
  }

  const onChangePassword = async (values) => {
    try {
      await authAPI.changePassword(values)
      toast.success('Password changed successfully')
      passwordForm.reset({ old_password: '', new_password: '' })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Password change failed'))
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading organization settings" />
  }

  return (
    <div className="space-y-6">
      <ProfilePageHeader
        description="Manage your admin profile and organization identity settings."
      />

      <ProfileTwoColumnLayout>
        <AccountDetailsCard
          headerAction={
            <button 
              type="button" 
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="flex items-center gap-1.5 text-sm font-bold text-[#4a40e0] transition-colors hover:text-[#3d30d4]"
            >
              {isEditingProfile ? <><X className="h-4 w-4"/> Cancel</> : <><Pencil className="h-3.5 w-3.5"/> Edit Profile</>}
            </button>
          }
          footer={
            <div className="mt-8 space-y-4 border-t border-slate-200/70 pt-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#242f41]">
                  <Building2 className="h-4 w-4 text-[#4a40e0]" />
                  <p className="text-sm font-bold">Organization Settings</p>
                  <button 
                    onClick={() => setIsEditingOrg(!isEditingOrg)}
                    className="ml-1 rounded-full p-1.5 transition-colors hover:bg-indigo-50 text-slate-400 hover:text-[#4a40e0]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="chip capitalize">Plan: {meta?.plan || 'free'}</span>
                  <span className="chip">{meta?.is_active ? 'Active' : 'Suspended'}</span>
                  {meta?.plan_expires_at && (
                    <span className="chip bg-amber-50 text-amber-700 border-amber-200">
                      Expires: {new Date(meta.plan_expires_at).toLocaleDateString('en-GB')}
                    </span>
                  )}
                </div>
              </div>

              {isEditingOrg ? (
                <form className="grid gap-3 md:max-w-xl" onSubmit={orgForm.handleSubmit(onSubmitOrg)}>
                  <label className="text-sm font-semibold text-slate-700">
                    Organization name
                    <input
                      className="mt-1 w-full rounded-xl border border-transparent bg-[#ecf1ff] px-3 py-2.5 text-sm text-[#242f41] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#4a40e0]/10"
                      {...orgForm.register('name', { required: true })}
                    />
                  </label>

                  <label className="text-sm font-semibold text-slate-700">
                    Organization email
                    <input
                      type="email"
                      className="mt-1 w-full rounded-xl border border-transparent bg-[#ecf1ff] px-3 py-2.5 text-sm text-[#242f41] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#4a40e0]/10"
                      {...orgForm.register('email', { required: true })}
                    />
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#4a40e0] to-[#7d7bf0] px-4 py-2 text-sm font-bold text-white shadow-lg transition-all hover:brightness-105"
                    >
                      <Save className="h-4 w-4"/> Save Organization
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingOrg(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Official Name</p>
                    <p className="text-base font-bold text-slate-900">{orgForm.getValues('name')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Official Email</p>
                    <p className="text-base font-bold text-slate-900">{orgForm.getValues('email')}</p>
                  </div>
                </div>
              )}
            </div>
          }
        >
          <form onSubmit={profileForm.handleSubmit(onSubmitProfile)}>
            <ProfileDetailsGrid>
              <ProfileDetailField 
                label="Full Name" 
                value={isEditingProfile ? (
                  <input 
                    className="mt-1.5 w-full rounded-xl border border-transparent bg-[#ecf1ff] px-3 py-2 text-sm font-bold text-[#242f41] outline-none focus:bg-white focus:ring-2 focus:ring-[#4a40e0]/20"
                    {...profileForm.register('full_name', { required: true })}
                  />
                ) : (profile?.full_name || '-')} 
                prominent 
              />
              <ProfileDetailField 
                label="Email Address" 
                value={isEditingProfile ? (
                  <input 
                    className="mt-1.5 w-full rounded-xl border border-transparent bg-[#ecf1ff] px-3 py-2 text-sm font-bold text-[#242f41] outline-none focus:bg-white focus:ring-2 focus:ring-[#4a40e0]/20"
                    {...profileForm.register('email', { required: true })}
                  />
                ) : (profile?.email || '-')} 
                valueClassName="leading-tight" 
              />
              <ProfileDetailField label="Role" value={<ProfileRoleBadge label={roleLabel} />} />
              <ProfileDetailField label="Organization" value={orgForm.watch('name') || '-'} />
            </ProfileDetailsGrid>
            
            {isEditingProfile && (
              <div className="mt-6 flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-[#4a40e0] px-4 py-2 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#3d30d4]"
                >
                  <Save className="h-4 w-4"/> Update Profile
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </AccountDetailsCard>

        <SecurityCard
          form={passwordForm}
          onSubmit={onChangePassword}
          strengthScore={strengthScore}
          strengthLabel={strengthLabel}
          twoFactorEnabled={profile?.two_factor_enabled}
          onTwoFactorToggle={onTwoFactorToggle}
        />
        <AppearanceCard />
      </ProfileTwoColumnLayout>

      <Modal 
        isOpen={is2FAModalOpen} 
        onClose={() => setIs2FAModalOpen(false)}
        title="Setup Two-Factor Auth"
      >
        <div className="flex flex-col items-center gap-6">
          <p className="text-center text-sm font-medium text-slate-600">
            Scan this QR code with Google Authenticator or Microsoft Authenticator
          </p>
          
          <div className="overflow-hidden rounded-2xl border-4 border-slate-100 bg-white p-2">
            {qrCode && <img src={`data:image/png;base64,${qrCode}`} alt="2FA QR Code" className="h-48 w-48" />}
          </div>

          <div className="w-full space-y-2">
            <label className="text-xs font-bold text-[#515c70]">Verification Code</label>
            <input
              type="text"
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-transparent bg-[#ecf1ff] px-4 py-3 text-center text-lg font-bold tracking-[0.2em] text-[#242f41] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#4a40e0]/10"
              value={verificationToken}
              onChange={(e) => setVerificationToken(e.target.value)}
              maxLength={6}
            />
          </div>

          <button
            onClick={onVerify2FA}
            disabled={isVerifying || verificationToken.length < 6}
            className="w-full rounded-xl bg-[#4a40e0] py-3.5 text-sm font-bold text-white transition-all hover:bg-[#3d30d4] disabled:opacity-50"
          >
            {isVerifying ? 'Verifying...' : 'Activate 2FA'}
          </button>
        </div>
      </Modal>
      
      <Modal
        isOpen={isDisableModalOpen}
        onClose={() => setIsDisableModalOpen(false)}
        title="Disable 2FA"
      >
        <div className="flex flex-col gap-6">
          <div className="rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-700">
            Disabling Two-Factor Authentication will make your account less secure. Please confirm your password to proceed.
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#515c70]">CONFIRM PASSWORD</label>
            <input
              type="password"
              placeholder="Enter your password"
              className="w-full rounded-xl border border-transparent bg-[#ecf1ff] px-4 py-3 text-sm text-[#242f41] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#4a40e0]/10"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button
            onClick={onConfirmDisable2FA}
            disabled={isDisabling || !confirmPassword}
            className="w-full rounded-xl bg-rose-600 py-3.5 text-sm font-bold text-white transition-all hover:bg-rose-700 disabled:opacity-50"
          >
            {isDisabling ? 'Disabling...' : 'Confirm Disable 2FA'}
          </button>
        </div>
      </Modal>
    </div>
  )
}

export default OrganizationSettings
