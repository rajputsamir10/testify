"use client"

import { Building, LayoutDashboard, LibraryBig, Settings, Users2 } from 'lucide-react'
import AppShell from '../components/AppShell'

const links = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users2 },
  { to: '/admin/departments', label: 'Departments', icon: LibraryBig },
  { to: '/admin/courses', label: 'Courses', icon: LibraryBig },
  { to: '/admin/organization', label: 'Organization & Stations', icon: Building },
]

function AdminLayout({ children }) {
  return (
    <AppShell
      roleLabel="admin"
      accentClass="bg-gradient-to-br from-indigo-600 to-cyan-500"
      links={links}
      showSidebarLogout
      showHeaderLogout={false}
    >
      {children}
    </AppShell>
  )
}

export default AdminLayout
