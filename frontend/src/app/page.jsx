"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import LoadingSpinner from '../components/LoadingSpinner'
import Landing from '../views/Landing'
import AppLanding from '../views/AppLanding'
import { useAuth } from '../context/AuthContext'
import { Capacitor } from '@capacitor/core'

const ROLE_HOME_MAP = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student/exams',
  god: '/god',
}

export default function Page() {
  const { loading, isAuthenticated, user } = useAuth()
  const router = useRouter()
  const [isAppView, setIsAppView] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isNative =
        (typeof Capacitor !== 'undefined' && Capacitor.isNativePlatform()) ||
        Boolean(window?.Capacitor?.isNativePlatform?.()) ||
        window.location.search.includes('platform=app') ||
        window.location.search.includes('app=true')
      setIsAppView(isNative)
    }
  }, [])

  useEffect(() => {
    if (loading) {
      return
    }

    if (isAuthenticated) {
      router.replace(ROLE_HOME_MAP[user?.role] || '/login-selection')
      return
    }
  }, [loading, isAuthenticated, router, user?.role])

  if (loading) {
    return <LoadingSpinner fullscreen text="Loading" />
  }

  if (!isAuthenticated) {
    // Renders the dedicated native mobile app index in Android app, and marketing Landing on website
    return isAppView ? <AppLanding /> : <Landing />
  }

  return <LoadingSpinner fullscreen text="Preparing workspace" />
}
