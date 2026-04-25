"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import LoadingSpinner from '../components/LoadingSpinner'
import Landing from '../views/Landing'
import { useAuth } from '../context/AuthContext'

const ROLE_HOME_MAP = {
  admin: '/admin',
  teacher: '/teacher',
  student: '/student',
  god: '/god',
}

export default function Page() {
  const { loading, isAuthenticated, user } = useAuth()
  const router = useRouter()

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
    return <Landing />
  }

  return <LoadingSpinner fullscreen text="Preparing workspace" />
}
