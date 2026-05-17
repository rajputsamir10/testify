import api from './axios'
import { getDeviceFingerprint } from '../utils/security'

export const authAPI = {
  checkEmail: (payload) => api.post('/auth/check-email/', payload),
  requestAdminSignupOtp: (payload) => api.post('/auth/admin/signup/request-otp/', payload),
  verifyAdminSignupOtp: (payload) => api.post('/auth/admin/signup/verify-otp/', payload),
  adminSignup: (payload) => api.post('/auth/admin/signup/', payload),
  adminLogin: (payload) => api.post('/auth/admin/login/', payload),
  teacherLogin: (payload) => api.post('/auth/teacher/login/', { ...payload, device_fingerprint: getDeviceFingerprint() }),
  studentLogin: (payload) => api.post('/auth/student/login/', { ...payload, device_fingerprint: getDeviceFingerprint() }),
  godLogin: (payload) => api.post('/auth/god/login/', payload),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  me: () => api.get('/auth/me/'),
  changePassword: (payload) => api.post('/auth/change-password/', payload),
  forgotPassword: (payload) => api.post('/auth/forgot-password/', payload),
  verifyOtp: (payload) => api.post('/auth/verify-otp/', payload),
  resetPassword: (payload) => api.post('/auth/reset-password/', payload),
  
  // Two-Factor Authentication
  setup2FA: () => api.post('/auth/2fa/setup/'),
  verify2FA: (payload) => api.post('/auth/2fa/verify/', payload),
  disable2FA: (payload) => api.post('/auth/2fa/disable/', payload),
  loginVerify2FA: (payload) => api.post('/auth/2fa/login-verify/', { ...payload, device_fingerprint: getDeviceFingerprint() }),
}
