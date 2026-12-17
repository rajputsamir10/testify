"use client"

import { Suspense } from 'react'
import { ToastContainer } from 'react-toastify'
import RouteTransitionLoader from '../components/RouteTransitionLoader'
import ThemeToggleButton from '../components/ThemeToggleButton'
import { AuthProvider } from '../context/AuthContext'
import { ThemeProvider } from '../context/ThemeContext'

export default function Providers({ children }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        {children}
        <Suspense fallback={null}>
          <RouteTransitionLoader />
        </Suspense>
        <ToastContainer position="top-right" autoClose={2500} />
      </AuthProvider>
    </ThemeProvider>
  )
}
