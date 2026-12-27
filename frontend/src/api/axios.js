// Copyright (c) 2026 Sharkgrid. All rights reserved.
import axios from 'axios'
import { getDeviceFingerprint } from '../utils/security'
import { Capacitor } from '@capacitor/core'
import { getAccessToken, getRefreshToken, setAuthTokens, clearAuthTokens } from '../utils/authStorage'
import { loadStationSession, updateServerClockOffset } from '../utils/stationSigner'

function alignLocalApiHost(baseUrl) {
  if (typeof window === 'undefined') {
    return baseUrl
  }

  try {
    const apiUrl = new URL(baseUrl, window.location.origin)
    const appHost = window.location.hostname
    const localHosts = new Set(['localhost', '127.0.0.1'])

    if (localHosts.has(appHost) && localHosts.has(apiUrl.hostname) && apiUrl.hostname !== appHost) {
      apiUrl.hostname = appHost
      return apiUrl.toString().replace(/\/$/, '')
    }
  } catch {
    // Keep configured base URL if parsing fails.
  }

  return baseUrl
}

const API_BASE_URL = alignLocalApiHost(process.env.NEXT_PUBLIC_API_BASE_URL || '/api')

const PUBLIC_PATH_PREFIXES = [
  '/login-selection',
  '/admin-login',
  '/teacher-login',
  '/student-login',
  '/god-login',
  '/forgot-password',
  '/verify-otp',
  '/reset-password',
]

function isPublicPath(pathname = '') {
  if (pathname === '/') {
    return true
  }

  return PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

api.interceptors.request.use(
  async (config) => {
    const fingerprint = getDeviceFingerprint()
    if (fingerprint) {
      config.headers['X-Device-Fingerprint'] = fingerprint
    }

    const token = getAccessToken()
    if (token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${token}`
    }

    if (typeof window !== 'undefined') {
      if (typeof window.__TESTIFY_STATION_SIGN_ASYNC__ !== 'function' && typeof window.__TESTIFY_STATION_SIGN__ !== 'function') {
        loadStationSession()
      }
      if (typeof window.__TESTIFY_STATION_SIGN_ASYNC__ === 'function') {
        try {
          const signed = await window.__TESTIFY_STATION_SIGN_ASYNC__()
          if (signed?.station_id && signed?.timestamp && signed?.signature) {
            config.headers['X-Station-Id'] = signed.station_id
            config.headers['X-Station-Timestamp'] = String(signed.timestamp)
            config.headers['X-Station-Signature'] = signed.signature
            if (signed.os_digest) {
              config.headers['X-OS-Digest'] = signed.os_digest
            }
          }
        } catch {
          // Ignore signer errors
        }
      } else if (typeof window.__TESTIFY_STATION_SIGN__ === 'function') {
        try {
          const signed = window.__TESTIFY_STATION_SIGN__()
          if (signed?.station_id && signed?.timestamp && signed?.signature) {
            config.headers['X-Station-Id'] = signed.station_id
            config.headers['X-Station-Timestamp'] = String(signed.timestamp)
            config.headers['X-Station-Signature'] = signed.signature
          }
        } catch {
          // Ignore signer errors and fall back to standard headers
        }
      }

      const ua = String(navigator.userAgent || '')
      if (window.__TESTIFY_OS__ || ua.includes('TestifyOS')) {
        config.headers['X-Testify-Client'] = 'os-kiosk-v1'
        const sigMatch = ua.match(/TestifySig\/([a-f0-9]{64})/i)
        if (sigMatch && sigMatch[1]) {
          config.headers['X-Testify-OS-Signature'] = sigMatch[1]
        }
      } else if (
        (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) ||
        Boolean(window?.Capacitor?.isNativePlatform?.()) ||
        window?.location?.protocol === 'capacitor:' ||
        window?.location?.protocol === 'ionic:'
      ) {
        config.headers['X-Testify-Client'] = 'android-app-v1'
      }
    }

    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => {
    updateServerClockOffset(response?.headers?.date)
    return response
  },
  async (error) => {
    updateServerClockOffset(error?.response?.headers?.date)
    const originalRequest = error.config
    const status = error?.response?.status
    const requestUrl = String(originalRequest?.url || '')
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : ''
    const isAuthRequest = requestUrl.includes('/auth/')
    const canRetryAuthRequest =
      requestUrl.includes('/auth/me/') ||
      requestUrl.includes('/auth/logout/') ||
      requestUrl.includes('/auth/change-password/')
    const isSessionCheckRequest = requestUrl.includes('/auth/me/')
    const isPublicRoute = isPublicPath(currentPath)

    // On public routes, a bootstrap /auth/me/ 401 should not trigger refresh.
    if (status === 401 && isSessionCheckRequest && isPublicRoute) {
      return Promise.reject(error)
    }

    if (
      status === 401 &&
      !originalRequest?._retry &&
      !requestUrl.includes('/auth/token/refresh/') &&
      (!isAuthRequest || canRetryAuthRequest)
    ) {
      originalRequest._retry = true
      try {
        const refreshToken = getRefreshToken()
        const payload = refreshToken ? { refresh: refreshToken } : {}
        const refreshResponse = await api.post('/auth/token/refresh/', payload)
        const newAccess = refreshResponse?.data?.access
        const newRefresh = refreshResponse?.data?.refresh
        if (newAccess) {
          setAuthTokens(newAccess, newRefresh)
          originalRequest.headers['Authorization'] = `Bearer ${newAccess}`
        }
        return api(originalRequest)
      } catch (refreshError) {
        clearAuthTokens()
        const shouldRedirect = !isSessionCheckRequest && !isPublicRoute

        if (shouldRedirect) {
          // Derive role from the current URL path — never trust forgeable localStorage
          const path = window.location.pathname
          const role = path.includes('teacher') ? 'teacher'
            : path.includes('student') ? 'student'
            : 'admin'
          window.location.href = `/${role}-login`
        }

        return Promise.reject(refreshError)
      }
    }

    // --- Status-code-aware logging for non-401 errors ---
    // These warnings help during development and are harmless in production.
    if (process.env.NODE_ENV !== 'production' && status) {
      const tag = `[API ${status}]`
      if (status === 403) console.warn(tag, 'Forbidden:', requestUrl)
      else if (status === 404) console.warn(tag, 'Not Found:', requestUrl)
      else if (status === 409) console.warn(tag, 'Conflict:', requestUrl)
      else if (status === 423) console.warn(tag, 'Locked:', requestUrl)
      else if (status === 429) console.warn(tag, 'Rate Limited:', requestUrl)
      else if (status >= 500) console.error(tag, 'Server Error:', requestUrl)
    }

    return Promise.reject(error)
  },
)

export default api
