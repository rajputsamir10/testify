"use client"

import { ClipboardCheck, FilePlus2, LayoutDashboard, Puzzle, Settings, UserCircle2 } from 'lucide-react'
import AppShell from '../components/AppShell'

const links = [
  { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/teacher/create-exam', label: 'Create Exam', icon: FilePlus2 },
  { to: '/teacher/evaluate', label: 'Evaluate', icon: ClipboardCheck },
  { to: '/teacher/exams', label: 'Manage Qs', icon: Puzzle },
  { to: '/teacher/profile', label: 'Profile', icon: UserCircle2 },
]

function TeacherLayout({ children }) {
  return (
    <AppShell
      roleLabel="teacher"
      accentClass="bg-gradient-to-br from-[#170C79] to-[#56B6C6]"
      links={links}
      showSidebarLogout
      showHeaderLogout={false}
    >
      {children}
    </AppShell>
  )
}

export default TeacherLayout
