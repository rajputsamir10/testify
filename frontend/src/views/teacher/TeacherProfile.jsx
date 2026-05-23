"use client"

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { ImagePlus } from 'lucide-react'
import { authAPI } from '../../api/authAPI'
import { examAPI } from '../../api/examAPI'
import LoadingSpinner from '../../components/LoadingSpinner'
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

function TeacherProfile() {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [photoFile, setPhotoFile] = useState(null)

  // 2FA States
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false)
  const [qrCode, setQrCode] = useState(null)
  const [verificationToken, setVerificationToken] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  const [isDisableModalOpen, setIsDisableModalOpen] = useState(false)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isDisabling, setIsDisabling] = useState(false)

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

  const roleLabel = (profile?.role || 'teacher')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())

  const loadData = async () => {
    setLoading(true)
    try {
      const { data } = await examAPI.getTeacherProfile()
      setProfile(data)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to load teacher profile'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const onUploadPhoto = async () => {
    if (!photoFile) {
      toast.error('Please choose an image file first')
      return
    }

    // 1. Validate file size (1MB max)
    const max_size_mb = 1
    if (photoFile.size > max_size_mb * 1024 * 1024) {
      toast.error(`Image must be less than ${max_size_mb}MB.`)
      return
    }

    // 2. Validate MIME type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png']
    if (!validTypes.includes(photoFile.type)) {
      toast.error('Only JPG, JPEG, and PNG images are allowed.')
      return
    }

    // 3. Prevent double extensions (e.g. image.php.jpg)
    const fileNameParts = photoFile.name.split('.')
    if (fileNameParts.length > 2) {
      toast.error('Files with multiple extensions are not allowed.')
      return
    }

    try {
      const formData = new FormData()
      formData.append('profile_photo', photoFile)
      await examAPI.uploadTeacherProfilePhoto(formData)
      toast.success('Profile photo updated')
      setPhotoFile(null)
      await loadData()
    } catch (error) {
      toast.error(getErrorMessage(error, 'Unable to upload profile photo'))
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
    return <LoadingSpinner text="Loading teacher profile" />
  }

  return (
    <div className="space-y-6">
      <ProfilePageHeader
        description="Your teaching identity, profile photo, and account security settings."
      />

      <ProfileTwoColumnLayout>
        <AccountDetailsCard
          footer={
            <div className="mt-8 space-y-3 border-t border-slate-200/70 pt-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#475569]">Profile Photo</p>
                <span className="rounded-full bg-[#8ACBD0] px-3 py-1 text-[10px] font-bold text-[#170C79]">Optional</span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                {profile?.profile_photo ? (
                  <img
                    src={profile.profile_photo}
                    alt="Teacher profile"
                    className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                )}

                <div className="min-w-[220px] flex-1 space-y-3">
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={(event) => setPhotoFile(event.target.files?.[0] || null)}
                    className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={onUploadPhoto}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#170C79] to-[#56B6C6] px-4 py-2.5 text-sm font-bold text-white shadow-[0_12px_22px_-14px_rgba(74,64,224,0.9)] transition-all hover:brightness-105"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Upload photo
                  </button>
                </div>
              </div>
            </div>
          }
        >
          <ProfileDetailsGrid>
            <ProfileDetailField label="Full Name" value={profile?.full_name || '-'} prominent />
            <ProfileDetailField label="Email Address" value={profile?.email || '-'} valueClassName="leading-tight" />
            <ProfileDetailField label="Role" value={<ProfileRoleBadge label={roleLabel} />} />
            <ProfileDetailField label="Department" value={profile?.department_name || '-'} />
            <ProfileDetailField label="Teacher ID" value={profile?.teacher_id || '-'} valueClassName="leading-tight" />
          </ProfileDetailsGrid>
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
            <label className="text-xs font-bold text-[#475569]">Verification Code</label>
            <input
              type="text"
              placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-transparent bg-[#8ACBD0] px-4 py-3 text-center text-lg font-bold tracking-[0.2em] text-[#0F172A] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#170C79]/10"
              value={verificationToken}
              onChange={(e) => setVerificationToken(e.target.value)}
              maxLength={6}
            />
          </div>

          <button
            onClick={onVerify2FA}
            disabled={isVerifying || verificationToken.length < 6}
            className="w-full rounded-xl bg-[#170C79] py-3.5 text-sm font-bold text-white transition-all hover:bg-[#11085c] disabled:opacity-50"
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
            <label className="text-xs font-bold text-[#475569]">CONFIRM PASSWORD</label>
            <input
              type="password"
              placeholder="Enter your password"
              className="w-full rounded-xl border border-transparent bg-[#8ACBD0] px-4 py-3 text-sm text-[#0F172A] outline-none transition-all focus:bg-white focus:ring-4 focus:ring-[#170C79]/10"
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

export default TeacherProfile
