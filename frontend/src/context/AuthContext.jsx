"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { jwtDecode } from 'jwt-decode'
import { authAPI } from '../api/authAPI'
import { setAuthTokens, clearAuthTokens } from '../utils/authStorage'

const AuthContext = createContext(null)

function normalizeUser(payload) {
  if (!payload) {
    return null
  }

  return {
    id: payload.id ?? payload.user_id ?? null,
    full_name: payload.full_name ?? '',
    role: payload.role ?? null,
    roll_number: payload.roll_number ?? '',
    organization_id: payload.organization_id ?? payload.organization ?? null,
    organization_name: payload.organization_name ?? '',
    department_id: payload.department_id ?? payload.department ?? null,
    department_name: payload.department_name ?? '',
    course_id: payload.course_id ?? payload.course ?? null,
    course_name: payload.course_name ?? '',
    plan: payload.plan ?? null,
    email: payload.email ?? '',
  }
}

function parseUserFromToken(token) {
  try {
    const decoded = jwtDecode(token)
    const expMs = decoded.exp ? decoded.exp * 1000 : 0

    if (expMs && Date.now() > expMs) {
      return null
    }

    return normalizeUser(decoded)
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const authVersionRef = useRef(0)

  useEffect(() => {
    let active = true
    const bootstrapVersion = authVersionRef.current

    const bootstrapSession = async () => {
      try {
        const { data } = await authAPI.me()
        if (!active || bootstrapVersion !== authVersionRef.current) {
          return
        }

        const normalized = normalizeUser(data)
        setUser(normalized)
      } catch {
        if (active && bootstrapVersion === authVersionRef.current) {
          setUser(null)
        }
      } finally {
        if (active && bootstrapVersion === authVersionRef.current) {
          setLoading(false)
        }
      }
    }

    bootstrapSession()

    return () => {
      active = false
    }
  }, [])

  const login = useCallback((firstArg, secondArg, thirdArg) => {
    authVersionRef.current += 1
    setLoading(false)

    let resolvedUser = null
    let accessToken = null
    let refreshToken = null

    // Determine access token, refresh token, and user from whatever arguments are supplied
    if (typeof firstArg === 'string') {
      accessToken = firstArg
      resolvedUser = parseUserFromToken(firstArg)
    } else if (firstArg && typeof firstArg === 'object') {
      resolvedUser = normalizeUser(firstArg)
      if (firstArg.access) accessToken = firstArg.access
      if (firstArg.refresh) refreshToken = firstArg.refresh
    }

    if (typeof secondArg === 'string') {
      refreshToken = secondArg
    } else if (secondArg && typeof secondArg === 'object') {
      if (secondArg.refresh) refreshToken = secondArg.refresh
      if (!resolvedUser) resolvedUser = normalizeUser(secondArg)
    }

    if (typeof thirdArg === 'string' && !accessToken) {
      accessToken = thirdArg
    } else if (thirdArg && typeof thirdArg === 'object' && !resolvedUser) {
      resolvedUser = normalizeUser(thirdArg)
    }

    if (accessToken || refreshToken) {
      setAuthTokens(accessToken, refreshToken)
    }

    if (resolvedUser) {
      setUser(resolvedUser)
      return
    }

    const loginVersion = authVersionRef.current

    authAPI
      .me()
      .then(({ data }) => {
        if (loginVersion !== authVersionRef.current) {
          return
        }
        const normalized = normalizeUser(data)
        setUser(normalized)
      })
      .catch(() => {
        if (loginVersion === authVersionRef.current) {
          setUser(null)
        }
      })
  }, [])

  const logout = useCallback(async () => {
    authVersionRef.current += 1
    clearAuthTokens()

    try {
      await authAPI.logout()
    } catch {
      // Ignore logout API errors and clear local state regardless.
    }

    const role = user?.role || 'admin'
    localStorage.removeItem('role')
    setLoading(false)
    setUser(null)
    window.location.href = `/${role}-login`
  }, [user])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      logout,
      setUser,
    }),
    [user, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
