"use client"

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { BarChart2, BookOpenCheck, LayoutDashboard, Puzzle, Settings, UserCircle2 } from 'lucide-react'
import AppShell from '../components/AppShell'

const allLinks = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/exams', label: 'Available Exams', icon: BookOpenCheck },
  { to: '/student/playground', label: 'Playground', icon: Puzzle },
  { to: '/student/results', label: 'Results', icon: BarChart2 },
  { to: '/student/profile', label: 'Profile', icon: UserCircle2 },
]

const kioskLinks = [
  { to: '/student/exams', label: 'Available Exams', icon: BookOpenCheck },
]

function StudentLayout({ children }) {
  const router = useRouter()
  const pathname = usePathname()
  const [isKiosk, setIsKiosk] = useState(() => {
    if (typeof window === 'undefined') return false
    const ua = navigator.userAgent || ''
    return Boolean(ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua))
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const ua = navigator.userAgent || ''
    const isKioskMode = Boolean(ua.includes('TestifyOS') && /TestifySig\/[a-f0-9]{64}/i.test(ua))

    if (isKioskMode) {
      sessionStorage.setItem('testify_kiosk_mode', '1')
      if (!isKiosk) {
        setIsKiosk(true)
      }
      // Restrict routes in Kiosk Mode: Only allow /student/exams and its subroutes ([id]/attempt, instructions, disclaimer)
      if (pathname && !pathname.startsWith('/student/exams')) {
        router.replace('/student/exams')
      }
    } else {
      sessionStorage.removeItem('testify_kiosk_mode')
    }
  }, [pathname, router, isKiosk])

  return (
    <AppShell
      roleLabel="student"
      accentClass="bg-gradient-to-br from-indigo-600 to-cyan-500"
      brandSubtitle={isKiosk ? "Secure Exam Kiosk" : "Digital Curator"}
      searchPlaceholder="Search exams..."
      links={isKiosk ? kioskLinks : allLinks}
      showSidebarLogout={!isKiosk}
      showHeaderLogout={!isKiosk}
      isKiosk={isKiosk}
    >
      {children}
    </AppShell>
  )
}

export default StudentLayout
