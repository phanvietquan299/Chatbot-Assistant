import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import {
  IconUsers, IconBook, IconFileDescription, IconCalendarEvent,
  IconShieldCheck, IconUpload, IconChevronLeft, IconChevronRight,
  IconX, IconTrendingUp, IconActivity, IconAlertCircle, IconLogout,
} from '@tabler/icons-react'
import { ChevronDown, CircleUserRound, LifeBuoy, LogOut } from 'lucide-react'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { AdminOverviewPage } from './admin/AdminOverviewPage'
import { UsersPage } from './admin/UsersPage'
import { SubjectsPage } from './admin/SubjectsPage'
import { AssignmentsPage } from './admin/AssignmentsPage'
import { DocumentsPage } from './admin/DocumentsPage'
import { QuizzesPage } from './admin/QuizzesPage'
import { SubjectDetailPage } from './SubjectDetailPage'
import { clearAuthSession, getAuthDisplayName, getAuthEmail, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiUpload } from '../lib/dashboardApi'

/* ─── Types ───────────────────────────────────────────────────── */
interface UserItem { id: number; email: string; role: 'ADMIN' | 'TEACHER' | 'STUDENT'; full_name: string; is_active?: boolean }
interface SubjectItem { id: number; subject_code: string; subject_name: string; credits: number; is_active: boolean; teachers?: number[]; active_students_count?: number }
interface EnrollmentItem { id: number; subject: number; student: number; status: string; grade: number | null }
interface DocumentItem { id: number; title: string; file_type: string; subject: number; created_at: string }
interface ScheduleItem { id: number; title: string; exam_type: string; exam_date: string; subject: number }

/* ─── Fallbacks ─────────────────────────────────────────────────── */
const fallbackUsers: UserItem[] = [
  { id: 1, email: 'admin@demo.local', role: 'ADMIN', full_name: 'System Admin', is_active: true },
  { id: 2, email: 'teacher@demo.local', role: 'TEACHER', full_name: 'Nguyen Van Teacher', is_active: true },
  { id: 3, email: 'student@demo.local', role: 'STUDENT', full_name: 'Le Thi Student', is_active: true },
]
const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', credits: 3, is_active: true, teachers: [2], active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', credits: 4, is_active: true, teachers: [2], active_students_count: 12 },
]
const fallbackDocuments: DocumentItem[] = [
  { id: 1, title: 'Chapter 1 Slides', file_type: 'LECTURE', subject: 1, created_at: new Date().toISOString() },
  { id: 2, title: 'AI Lab Notes', file_type: 'REFERENCE', subject: 2, created_at: new Date().toISOString() },
]
const fallbackSchedules: ScheduleItem[] = [
  { id: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18', subject: 1 },
  { id: 2, title: 'Final AI201', exam_type: 'FINAL', exam_date: '2026-05-10', subject: 2 },
]

/* ─── Helpers ─────────────────────────────────────────────────────── */
function formatDate(v: string) {
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString('vi-VN')
}

const ROLE_BORDER: Record<string, string> = {
  ADMIN:   'border-violet-400/40 bg-violet-400/15 text-violet-300',
  TEACHER: 'border-sky-400/40 bg-sky-400/15 text-sky-300',
  STUDENT: 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300',
}

const adminNavItems = [
  { label: 'Overview', description: 'System summary', to: '/admin', icon: IconActivity, active: true },
  { label: 'Users', description: 'Manage accounts', to: '/admin/users', icon: IconUsers },
  { label: 'Subjects', description: 'Subject catalog', to: '/admin/subjects', icon: IconBook },
  { label: 'Assignments', description: 'Teacher/student mapping', to: '/admin/assignments', icon: IconShieldCheck },
  { label: 'Documents', description: 'Uploaded files', to: '/admin/documents', icon: IconFileDescription },
  { label: 'Quizzes', description: 'Quiz generation', to: '/admin/quizzes', icon: IconCalendarEvent },
]

/* ─── StatCard ──────────────────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, accent }: {
  label: string; value: number
  icon: React.ComponentType<{ className?: string }>
  accent: 'violet' | 'sky' | 'green' | 'amber'
}) {
  const BORDERS = { violet: 'border-violet-400/25 bg-violet-400/10', sky: 'border-sky-400/25 bg-sky-400/10', green: 'border-emerald-400/25 bg-emerald-400/10', amber: 'border-amber-400/25 bg-amber-400/10' }
  const ICONS   = { violet: 'text-violet-300', sky: 'text-sky-300', green: 'text-emerald-300', amber: 'text-amber-300' }
  return (
    <div className={`glass-card flex items-center justify-between gap-4 p-5 ${BORDERS[accent]}`}>
      <div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-white/35">{label}</p>
        <p className="mt-2 text-[2rem] font-bold leading-none tracking-tight text-white">{value}</p>
      </div>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${BORDERS[accent]} ${ICONS[accent]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  )
}

/* ─── ActivityItem ──────────────────────────────────────────────── */
function ActivityItem({ title, meta, dot }: { title: string; meta: string; dot: 'emerald' | 'sky' | 'amber' | 'violet' }) {
  const DOT_COLORS = { emerald: 'bg-emerald-400', sky: 'bg-sky-400', amber: 'bg-amber-400', violet: 'bg-violet-400' }
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition hover:bg-white/[0.04]">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT_COLORS[dot]}`} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{title}</p>
        <p className="mt-0.5 text-xs text-white/40">{meta}</p>
      </div>
      <IconChevronRight className="mt-1.5 h-4 w-4 shrink-0 text-white/20" />
    </div>
  )
}

/* ─── ImportModal ───────────────────────────────────────────────── */
function ImportModal({ open, onClose, onSubmit, file, onFileChange, message, loading }: {
  open: boolean; onClose: () => void; onSubmit: () => void
  file: File | null; onFileChange: (f: File | null) => void
  message: string; loading: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-[1.5rem] border border-white/[0.08] bg-[#08101f] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.5)]" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/35">Admin action</p>
            <h2 className="mt-2 text-xl font-bold text-white">Import Excel</h2>
            <p className="mt-1 text-sm text-white/50">Upload subjects, users, or enrollment data.</p>
          </div>
          <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.05] text-white/60 transition hover:bg-white/[0.10]">
            <IconX className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-2 block text-[12px] font-medium uppercase tracking-[0.18em] text-white/40">Excel file</span>
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3">
              <IconUpload className="h-5 w-5 shrink-0 text-white/30" />
              <label className="cursor-pointer text-sm text-violet-400 hover:text-violet-300">
                {file ? file.name : 'Choose .xlsx file...'}
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={e => onFileChange(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </label>
          {message && (
            <p className={`rounded-xl border px-4 py-3 text-sm ${
              message.includes('success') || message.includes('completed')
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
            }`}>{message}</p>
          )}
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 h-11 rounded-2xl border border-white/[0.08] bg-white/[0.05] text-sm font-medium text-white/70 transition hover:bg-white/[0.10]">Cancel</button>
            <button onClick={onSubmit} disabled={loading || !file}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" />Importing...</> : 'Start import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Page ─────────────────────────────────────────────────────── */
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
