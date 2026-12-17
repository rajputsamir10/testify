"use client"

import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/adminAPI'
import { authAPI } from '../../api/authAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
import StationManagementPanel from '../../components/StationManagementPanel'
import {
  Building2,
  Check,
  Copy,
  Download,
  HardDrive,
  Key,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Terminal,
  UserRoundCog,
  X,
} from 'lucide-react'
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
import Link from 'next/link'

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

  // Testify OS & Daily Station Key States
  const [stationKeyData, setStationKeyData] = useState(null)
  const [loadingStationKey, setLoadingStationKey] = useState(false)
  const [regeneratingKey, setRegeneratingKey] = useState(false)
  const [downloadingIso, setDownloadingIso] = useState(false)
  const [copiedKey, setCopiedKey] = useState(false)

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
    },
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

  const isPaidPlan = meta?.plan === 'pro' || meta?.plan === 'enterprise'

  const loadStationKey = useCallback(async () => {
    setLoadingStationKey(true)
    try {
      const { data } = await adminAPI.getDailyStationKey()
      setStationKeyData(data)
    } catch {
      // Free plans or errors handled gracefully
    } finally {
      setLoadingStationKey(false)
    }
  }, [])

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

      if (plan?.plan === 'pro' || plan?.plan === 'enterprise') {
        try {
          const { data: keyRes } = await adminAPI.getDailyStationKey()
          setStationKeyData(keyRes)
        } catch {
          // ignore error if station key endpoint not permitted
        }
      }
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

  const handleCopyKey = () => {
    if (!stationKeyData?.station_key) return
    navigator.clipboard.writeText(stationKeyData.station_key)
    setCopiedKey(true)
    toast.success('Station Key copied to clipboard')
    setTimeout(() => setCopiedKey(false), 2000)
  }

  const handleRegenerateKey = async () => {
    if (
      !window.confirm(
        "Regenerating today's key will invalidate the previous key for new unlocks. Any already unlocked kiosk terminal will remain active until reboot. Proceed?"
      )
    ) {
      return
    }

    setRegeneratingKey(true)
    try {
      const { data } = await adminAPI.regenerateDailyStationKey()
      setStationKeyData(data)
      toast.success('New Daily Station Key generated!')
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to regenerate station key'))
    } finally {
      setRegeneratingKey(false)
    }
  }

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
          'Failed to retrieve Testify OS download. Pro or Enterprise plan required.'
        )
      )
    } finally {
      setDownloadingIso(false)
    }
  }

  if (loading) {
    return <LoadingSpinner text="Loading organization settings" />
  }

  return (
    <div className="space-y-6">
      <ProfilePageHeader description="Manage your institutional profile, organization settings, and physical lab stations." />

      <ProfileTwoColumnLayout>
        <AccountDetailsCard
          headerAction={
            <button
              type="button"
              onClick={() => setIsEditingProfile(!isEditingProfile)}
              className="flex items-center gap-1.5 text-sm font-bold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-cyan-400"
            >
              {isEditingProfile ? (
                <>
                  <X className="h-4 w-4" /> Cancel
                </>
              ) : (
                <>
                  <Pencil className="h-3.5 w-3.5" /> Edit Profile
                </>
              )}
            </button>
          }
          footer={
            <div className="mt-8 space-y-4 border-t border-slate-200/70 pt-5 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                  <Building2 className="h-4 w-4 text-indigo-600 dark:text-cyan-400" />
                  <p className="text-sm font-bold">Organization Settings</p>
                  <button
                    onClick={() => setIsEditingOrg(!isEditingOrg)}
                    className="ml-1 rounded-full p-1.5 transition-colors hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-cyan-400"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="chip capitalize">Plan: {meta?.plan || 'free'}</span>
                  <span className="chip">{meta?.is_active ? 'Active' : 'Suspended'}</span>
                  {meta?.plan_expires_at && (
                    <span className="chip bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400">
                      Expires: {new Date(meta.plan_expires_at).toLocaleDateString('en-GB')}
                    </span>
                  )}
                </div>
              </div>

              {isEditingOrg ? (
                <form className="grid gap-3 md:max-w-xl" onSubmit={orgForm.handleSubmit(onSubmitOrg)}>
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Organization name
                    <input
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400"
                      {...orgForm.register('name', { required: true })}
                    />
                  </label>

                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Organization email
                    <input
                      type="email"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400"
                      {...orgForm.register('email', { required: true })}
                    />
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:brightness-105"
                    >
                      <Save className="h-4 w-4" /> Save Organization
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingOrg(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Official Name</p>
                    <p className="text-base font-bold text-slate-900 dark:text-white">{orgForm.getValues('name')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Official Email</p>
                    <p className="text-base font-bold text-slate-900 dark:text-white">{orgForm.getValues('email')}</p>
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
                value={
                  isEditingProfile ? (
                    <input
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white focus:ring-2 focus:ring-indigo-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      {...profileForm.register('full_name', { required: true })}
                    />
                  ) : (
                    profile?.full_name || '-'
                  )
                }
                prominent
              />
              <ProfileDetailField
                label="Email Address"
                value={profile?.email || '-'}
                valueClassName="leading-tight"
              />
              <ProfileDetailField label="Role" value={<ProfileRoleBadge label={roleLabel} />} />
              <ProfileDetailField label="Organization" value={orgForm.watch('name') || '-'} />
            </ProfileDetailsGrid>

            {isEditingProfile && (
              <div className="mt-6 flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-lg transition-all hover:bg-indigo-700"
                >
                  <Save className="h-4 w-4" /> Update Profile
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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

      {/* Testify OS & Daily Station Keys Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#0c1626]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
              <HardDrive className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Testify OS & Lab Station Sentry
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/40 dark:text-cyan-400">
                  <Terminal className="h-3 w-3" /> Bare-Metal Appliance
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Lock down physical exam lab computers with live-booting bare-metal security and daily activation tokens.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isPaidPlan ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Institutional Licensed
              </span>
            ) : (
              <Link
                href="/admin/billing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow transition-all hover:brightness-105"
              >
                <Sparkles className="h-3.5 w-3.5" /> Upgrade to Pro
              </Link>
            )}
          </div>
        </div>

        {!isPaidPlan ? (
          <div className="mt-6 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-6 dark:border-amber-800/60 dark:bg-amber-950/20">
            <h3 className="text-base font-bold text-amber-900 dark:text-amber-200">
              Testify OS Bare-Metal ISO is restricted to Pro & Enterprise Institutions
            </h3>
            <p className="mt-1 text-sm text-amber-800/90 dark:text-amber-300/80">
              Free plans operate in standard browser mode. Upgrade your institution to access our tamper-proof bootable ISO, hardware attestation, and rolling Daily Station Keys.
            </p>
            <div className="mt-4">
              <Link
                href="/admin/billing"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
              >
                View Institutional Plans
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Daily Station Key Column */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <Key className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400" /> Today&apos;s Lab Station Key
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {stationKeyData?.date || new Date().toISOString().slice(0, 10)}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                  <div className="font-mono text-2xl font-black tracking-widest text-indigo-600 dark:text-cyan-400">
                    {stationKeyData?.station_key || 'GENERATING...'}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {copiedKey ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRegenerateKey}
                      disabled={regeneratingKey}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
                      title="Force regenerate a new daily key"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${regeneratingKey ? 'animate-spin' : ''}`} />
                      Regenerate
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Lab technicians enter this key on physical kiosks once in the morning. Each station remains verified for all candidate shifts throughout the day without technician re-entry.
                </p>
              </div>
            </div>

            {/* Testify OS ISO Download Column */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <HardDrive className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400" /> Testify OS (x86_64 ISO)
                  </span>
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:bg-indigo-950/60 dark:text-cyan-400">
                    LTS Build
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    Direct-Boot Appliance for Test Centers
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Boots directly into the secured Testify kiosk without installing on the local hard drive. Fully eliminates host OS cheats, screen recording tools, and virtual machine hypervisors.
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200/60 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleDownloadIso}
                  disabled={downloadingIso}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition-all hover:brightness-105 disabled:opacity-50"
                >
                  <Download className={`h-4 w-4 ${downloadingIso ? 'animate-bounce' : ''}`} />
                  {downloadingIso ? 'Generating Secure Download...' : 'Download Testify OS (x86_64 ISO)'}
                </button>
                <p className="mt-2 text-center text-[11px] text-slate-400">
                  Flash to a USB flash drive using Rufus (UEFI) or balenaEtcher.
                </p>
              </div>
            </div>
          </div>
        )}

        {['pro', 'enterprise'].includes(organization?.plan) && organization?.is_active && (
          <div className="mt-6">
            <StationManagementPanel allowEnroll />
          </div>
        )}
      </div>

      <Modal isOpen={is2FAModalOpen} onClose={() => setIs2FAModalOpen(false)} title="Setup Two-Factor Auth">
        <div className="flex flex-col items-center gap-6">
          <p className="text-center text-sm font-medium text-slate-600 dark:text-slate-300">
            Scan this QR code with Google Authenticator or Microsoft Authenticator
          </p>

          <div className="overflow-hidden rounded-2xl border-4 border-slate-100 bg-white p-2">
            {qrCode && <img src={`data:image/png;base64,${qrCode}`} alt="2FA QR Code" className="h-48 w-48" />}
          </div>

          <div className="w-full space-y-2">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Verification Code</label>
            <input
              type="text"
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg font-bold tracking-[0.2em] text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400"
              value={verificationToken}
              onChange={(e) => setVerificationToken(e.target.value)}
              maxLength={6}
            />
          </div>

          <button
            onClick={onVerify2FA}
            disabled={isVerifying || verificationToken.length < 6}
            className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white transition-all hover:bg-indigo-700 disabled:opacity-50"
          >
            {isVerifying ? 'Verifying...' : 'Activate 2FA'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={isDisableModalOpen} onClose={() => setIsDisableModalOpen(false)} title="Disable 2FA">
        <div className="flex flex-col gap-6">
          <div className="rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
            Disabling Two-Factor Authentication will make your account less secure. Please confirm your password to proceed.
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">CONFIRM PASSWORD</label>
            <input
              type="password"
              placeholder="Enter your password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition-all focus:border-indigo-600 focus:bg-white focus:ring-4 focus:ring-indigo-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-cyan-400"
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