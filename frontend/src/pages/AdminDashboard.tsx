import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { apiGet } from '../lib/dashboardApi'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { CircleUserRound, ChevronDown, LifeBuoy, LogOut } from 'lucide-react'
import { BookIcon, DashboardIcon, FileIcon, SchoolIcon, UsersIcon, type IconComponent } from '../components/admin/AdminDashboardParts'
import { AdminOverviewPage } from './admin/AdminOverviewPage'
import { UsersPage } from './admin/UsersPage'
import { SubjectsPage } from './admin/SubjectsPage'
import { AssignmentsPage } from './admin/AssignmentsPage'
import { DocumentsPage } from './admin/DocumentsPage'
import { QuizzesPage } from './admin/QuizzesPage'
import { SubjectDetailPage } from './SubjectDetailPage'

interface UserItem {
  id: number
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
}

interface SubjectItem {
  id: number
  teachers?: number[]
}

interface DocumentItem {
  id: number
}

interface AdminNavItem {
  label: string
  to?: string
  description: string
  icon: IconComponent
  active?: boolean
}

const adminNavItems: AdminNavItem[] = [
  { label: 'Dashboard', to: '/admin', description: 'Tổng quan hệ thống', icon: DashboardIcon, active: true },
  { label: 'Users', to: '/admin/users', description: 'Quản lý tài khoản', icon: UsersIcon },
  { label: 'Subjects', to: '/admin/subjects', description: 'Quản lý học phần', icon: BookIcon },
  { label: 'Assignments', to: '/admin/assignments', description: 'Phân công & nhập dữ liệu', icon: SchoolIcon },
  { label: 'Documents', to: '/admin/documents', description: 'Tài liệu và tri thức', icon: FileIcon },
  { label: 'Quizzes', to: '/admin/quizzes', description: 'Tạo quiz theo đề tài', icon: FileIcon },
]

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [accountInfoOpen, setAccountInfoOpen] = useState(false)
  const currentRole = getAuthRole()
  const displayName = getAuthDisplayName() ?? 'Administrator'
  const email = getAuthEmail() ?? 'admin@example.com'
  const userMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    void loadOverviewCounts()
  }, [])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false)
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setUserMenuOpen(false)
        setAccountInfoOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== 'ADMIN') {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  async function loadOverviewCounts() {
    const [usersResult, subjectsResult, documentsResult] = await Promise.all([
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
    ])

    setUsers(usersResult.data ?? [])
    setSubjects(subjectsResult.data ?? [])
    setDocuments(documentsResult.data ?? [])
  }

  const stats = useMemo(
    () => ({
      users: users.length,
      teachers: users.filter((user) => user.role === 'TEACHER').length,
      students: users.filter((user) => user.role === 'STUDENT').length,
      subjects: subjects.length,
      docs: documents.length,
    }),
    [users, subjects, documents]
  )

  return (
    <DashboardShell
      title="Admin Dashboard"
      subtitle=""
    >
      <div className="grid flex-1 min-h-0 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="sticky top-0 flex h-fit min-h-[calc(100vh-11.5rem)] flex-col self-start rounded-[1.7rem] border border-slate-200 bg-[#27334a] p-4 text-white shadow-[0_16px_50px_rgba(15,23,42,0.18)]">
          <div className="rounded-[1.4rem] border border-white/10 bg-[linear-gradient(180deg,rgba(59,130,246,0.36),rgba(37,99,235,0.2))] p-4 shadow-[0_16px_32px_rgba(15,23,42,0.18)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500 text-lg font-bold text-white shadow-[0_8px_24px_rgba(37,99,235,0.35)]">
                A
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-white/60">Command Center</p>
                <p className="mt-1 text-sm font-medium text-white/90">Enterprise Admin</p>
              </div>
            </div>
          </div>

          <nav className="mt-4 space-y-2">
            {adminNavItems.map((item, index) => {
              const Icon = item.icon
              const isActive = item.active ?? index === 0

              if (item.to) {
                return (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    className={({ isActive: routeActive }) =>
                      [
                        'group flex items-center gap-3 rounded-[1.15rem] border px-3 py-3 transition',
                        routeActive || isActive
                          ? 'border-blue-500 bg-blue-500 text-white shadow-[0_12px_30px_rgba(37,99,235,0.35)]'
                          : 'border-blue-400/60 border-dashed bg-transparent text-white/65 hover:border-blue-300 hover:bg-white/5 hover:text-white',
                      ].join(' ')
                    }
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-current/10 bg-black/10 text-current/90 transition group-hover:bg-white/10">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div className="mt-0.5 text-xs opacity-75">{item.description}</div>
                    </div>
                  </NavLink>
                )
              }

              return (
                <div
                  key={item.label}
                  className="group flex items-center gap-3 rounded-[1.15rem] border border-blue-400/50 border-dashed bg-transparent px-3 py-3 text-white/60"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 transition group-hover:bg-white/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="mt-0.5 text-xs opacity-75">{item.description}</div>
                  </div>
                </div>
              )
            })}
          </nav>

          <div ref={userMenuRef} className="mt-auto pt-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((current) => !current)}
                className="flex w-full items-center gap-3 rounded-[1.15rem] border border-white/10 bg-white/5 px-3 py-3 text-left transition hover:bg-white/10"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-slate-900 shadow-sm">
                  {displayName ? displayName.slice(0, 2).toUpperCase() : 'AD'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{displayName}</div>
                  <div className="mt-0.5 text-xs uppercase tracking-[0.25em] text-white/45">{currentRole ?? 'ADMIN'}</div>
                  <div className="mt-1 truncate text-xs text-white/45">{email}</div>
                </div>
                <ChevronDown className={`h-4 w-4 shrink-0 text-white/30 transition-transform ${userMenuOpen ? 'rotate-180' : 'rotate-0'}`} />
              </button>

              {userMenuOpen ? (
                <div className="absolute bottom-[calc(100%+0.6rem)] left-0 right-0 z-30 overflow-hidden rounded-[1rem] border border-white/10 bg-[#20273a] p-1 shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false)
                      setAccountInfoOpen((current) => !current)
                    }}
                    className="flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/10"
                  >
                    <CircleUserRound className="h-4 w-4 text-white/65" />
                    Thông tin tài khoản
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false)
                      window.alert(`Hỗ trợ\n\nLiên hệ: ${email}\n\nNếu cần hỗ trợ kỹ thuật, hãy liên hệ bộ phận admin.`)
                    }}
                    className="flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/10"
                  >
                    <LifeBuoy className="h-4 w-4 text-white/65" />
                    Hỗ trợ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false)
                      clearAuthSession()
                      window.location.assign('/login')
                    }}
                    className="flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2 text-left text-sm text-red-200 transition hover:bg-red-500/15"
                  >
                    <LogOut className="h-4 w-4 text-red-200" />
                    Logout
                  </button>
                </div>
              ) : null}

              {accountInfoOpen ? (
                <div className="absolute bottom-[calc(100%+0.6rem)] left-0 right-0 z-20 mb-[7.8rem] rounded-[1rem] border border-white/10 bg-white/95 p-4 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.18)]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-500">Account info</p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">{displayName}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">{currentRole ?? 'ADMIN'}</p>
                  <p className="mt-2 text-xs text-slate-600">{email}</p>
                </div>
              ) : null}
            </div>
          </div>
        </aside>

        <main className="min-h-[calc(100vh-11.5rem)] overflow-visible rounded-[1.7rem] border border-slate-200 bg-transparent">
          <Routes>
            <Route index element={<AdminOverviewPage usersCount={stats.users} teachersCount={stats.teachers} studentsCount={stats.students} subjectsCount={stats.subjects} documentsCount={stats.docs} />} />
            <Route path="users" element={<UsersPage onUsersChanged={loadOverviewCounts} />} />
            <Route path="subjects" element={<SubjectsPage onSubjectsChanged={loadOverviewCounts} />} />
            <Route path="assignments" element={<AssignmentsPage onAssignmentsChanged={loadOverviewCounts} />} />
            <Route path="documents" element={<DocumentsPage onDocumentsChanged={loadOverviewCounts} />} />
            <Route path="quizzes" element={<QuizzesPage />} />
            <Route path="subjects/:subjectId" element={<SubjectDetailPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
    </DashboardShell>
  )
}
