import { useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { AIConfigPanel } from '../components/admin/modules/AIConfigPanel'
import { ChatInterface } from '../components/admin/modules/ChatInterface'
import { SubjectControl } from '../components/admin/modules/SubjectControl'
import { SystemMonitor } from '../components/admin/modules/SystemMonitor'
import { UserMetric } from '../components/admin/modules/UserMetric'
import { useAuth } from '../hooks/useAuth'

function NoirPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Module</p>
      <h2 className="mt-1 text-xl font-semibold text-black">{title}</h2>
      <p className="mt-2 text-sm text-zinc-600">{description}</p>
    </section>
  )
}

function renderRoleModules(role: 'ADMIN' | 'TEACHER' | 'STUDENT') {
  switch (role) {
    case 'ADMIN':
      return (
        <div className="grid gap-4">
          <UserMetric />
          <SubjectControl title="Quan ly mon hoc va phan quyen" />
          <ChatInterface />
          <SystemMonitor />
          <AIConfigPanel />
        </div>
      )

    case 'TEACHER':
      return (
        <div className="grid gap-4">
          <SubjectControl title="Teacher Subject Control" />
          <NoirPlaceholder title="QuizManager" description="Khoi quan ly quiz cho teacher (tao, cap nhat, theo doi)." />
          <NoirPlaceholder title="StudentTracker" description="Khoi theo doi tien do hoc tap va ket qua sinh vien." />
        </div>
      )

    case 'STUDENT':
      return (
        <div className="grid gap-4">
          <ChatInterface />
          <NoirPlaceholder title="SubjectSelector" description="Khoi chon mon hoc hoc tap theo allowed_subjects." />
          <NoirPlaceholder title="QuizTaker" description="Khoi lam quiz va xem ket qua ngay trong dashboard." />
        </div>
      )

    default:
      return null
  }
}

export function DashboardPage() {
  const { role, isAuthenticated, displayName, email } = useAuth()
  const [sidebarSearch, setSidebarSearch] = useState('')

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" replace />
  }

  const sidebarLinks = useMemo(() => {
    const allLinksByRole: Record<typeof role, Array<{ label: string; to: string; description: string; exact?: boolean }>> = {
      ADMIN: [
        { label: 'User Metrics', to: '/admin', description: 'Tong quan users/subjects/docs', exact: true },
        { label: 'Subject Control', to: '/admin', description: 'Quan ly mon hoc va phan quyen', exact: true },
        { label: 'Chat Interface', to: '/admin', description: 'Khung chat hoc tap cho student', exact: true },
        { label: 'System Monitor', to: '/admin', description: 'Theo doi logs va Docker', exact: true },
        { label: 'AI Config', to: '/admin', description: 'Cau hinh model AI', exact: true },
      ],
      TEACHER: [
        { label: 'Subject Control', to: '/dashboard', description: 'Quan ly hoc phan giang day', exact: true },
        { label: 'Quiz Manager', to: '/dashboard', description: 'Quan ly bo quiz', exact: true },
        { label: 'Student Tracker', to: '/dashboard', description: 'Theo doi ket qua hoc tap', exact: true },
      ],
      STUDENT: [
        { label: 'Chat Interface', to: '/student', description: 'Hoi dap theo context mon hoc', exact: true },
        { label: 'Subject Selector', to: '/student', description: 'Lua chon mon hoc hien tai', exact: true },
        { label: 'Quiz Taker', to: '/student', description: 'Lam quiz truc tiep', exact: true },
      ],
    }

    const keyword = sidebarSearch.trim().toLowerCase()
    return allLinksByRole[role].filter((item) => {
      if (!keyword) return true
      return `${item.label} ${item.description}`.toLowerCase().includes(keyword)
    })
  }, [role, sidebarSearch])

  const stats = useMemo(() => {
    switch (role) {
      case 'ADMIN':
        return [
          { label: 'Role', value: 'ADMIN' },
          { label: 'Mode', value: 'Full' },
        ]
      case 'TEACHER':
        return [
          { label: 'Role', value: 'TEACHER' },
          { label: 'Mode', value: 'Teaching' },
        ]
      case 'STUDENT':
        return [
          { label: 'Role', value: 'STUDENT' },
          { label: 'Mode', value: 'Learning' },
        ]
      default:
        return []
    }
  }, [role])

  return (
    <DashboardShell
      title="Unified Dashboard"
      subtitle="Single orchestrator page theo role voi phong cach Minimalist Noir."
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          role={role}
          title="Dashboard Modules"
          description="Mot file Dashboard.tsx duy nhat dieu phoi module theo role."
          links={sidebarLinks}
          searchValue={sidebarSearch}
          onSearchChange={setSidebarSearch}
          searchPlaceholder="Search modules..."
          stats={stats}
          footer={
            <div className="text-xs text-zinc-600">
              <p className="font-semibold text-zinc-900">{displayName}</p>
              <p className="mt-1">{email}</p>
            </div>
          }
        />

        <main className="space-y-4">
          <section className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Orchestrator</p>
            <p className="mt-1 text-sm text-zinc-700">
              Dashboard.tsx su dung switch-case theo userRole va goi cac module atomic tu src/components/admin/modules.
            </p>
          </section>
          {renderRoleModules(role)}
        </main>
      </div>
    </DashboardShell>
  )
}
