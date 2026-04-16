import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import {
  IconUsers, IconBook, IconFileDescription, IconCalendarEvent,
  IconShieldCheck, IconUpload, IconChevronLeft, IconChevronRight,
  IconX, IconTrendingUp, IconActivity, IconAlertCircle, IconLogout,
} from '@tabler/icons-react'
import { clearAuthSession, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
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
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [notes, setNotes] = useState<string[]>([])
  const [tableMode, setTableMode] = useState<'users' | 'subjects'>('users')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [importLoading, setImportLoading] = useState(false)

  function handleLogout() {
    clearAuthSession()
    window.location.assign('/login')
  }

  const currentRole = getAuthRole()
  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'ADMIN') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  useEffect(() => {
    Promise.all([
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
    ]).then(([ur, sr, _er, dr, scr]) => {
      setUsers(ur.data ?? fallbackUsers)
      setSubjects(sr.data ?? fallbackSubjects)
      setDocuments(dr.data ?? fallbackDocuments)
      setSchedules(scr.data ?? fallbackSchedules)
      setNotes([
        ur.error ? `Users: ${ur.error}` : 'Users synced',
        sr.error ? `Subjects: ${sr.error}` : 'Subjects synced',
        dr.error ? `Documents: ${dr.error}` : 'Documents synced',
        scr.error ? `Schedules: ${scr.error}` : 'Schedules synced',
      ])
    })
  }, [])

  const stats = useMemo(() => ({
    users:    users.length,
    teachers: users.filter(u => u.role === 'TEACHER').length,
    students: users.filter(u => u.role === 'STUDENT').length,
    subjects: subjects.length,
    docs:     documents.length,
  }), [users, subjects, documents])

  const activityItems = useMemo(() => {
    const docs = documents.slice(0, 2).map((d) => ({ title: d.title, meta: `${d.file_type} · ${formatDate(d.created_at)}`, dot: 'sky' as const }))
    const subs = subjects.slice(0, 2).map((s) => ({ title: s.subject_name, meta: `${s.subject_code} · ${s.active_students_count ?? 0} students`, dot: 'violet' as const }))
    const usrs = users.slice(0, 1).map((u) => ({
      title: u.full_name,
      meta: `${u.role} · ${u.is_active ? 'active' : 'inactive'}`,
      dot: (u.is_active ? 'emerald' : 'amber') as 'emerald' | 'amber',
    }))
    return [...docs, ...subs, ...usrs].slice(0, 6)
  }, [documents, subjects, users])

  async function handleImport() {
    if (!importFile) { setImportMessage('Choose a file first.'); return }
    setImportLoading(true)
    setImportMessage('')
    const fd = new FormData()
    fd.append('file', importFile)
    const res = await apiUpload<{ message?: string }>('/subjects/import-excel/', fd)
    setImportLoading(false)
    if (res.error || !res.data) {
      setImportMessage(res.error ?? 'Import failed')
    } else {
      setImportMessage(res.data.message ?? 'Import completed successfully.')
      setImportFile(null)
    }
  }

  const tableHeaders = tableMode === 'users'
    ? ['Name', 'Email', 'Role', 'Status']
    : ['Code', 'Subject', 'Credits', 'Students']

  const tableRows = tableMode === 'users'
    ? users.map(u => [u.full_name || u.email, u.email, u.role, u.is_active ? 'Active' : 'Inactive'])
    : subjects.map(s => [s.subject_code, s.subject_name, String(s.credits), String(s.active_students_count ?? 0)])

  const hasFailure = notes.some(n => n.includes('error') || n.includes('failed'))

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Atmosphere */}
      <div className="pointer-events-none fixed inset-0" style={{ background: 'radial-gradient(circle at top left, rgba(139,92,246,0.09), transparent 32%), radial-gradient(circle at top right, rgba(99,102,241,0.07), transparent 28%), radial-gradient(circle at bottom, rgba(16,185,129,0.05), transparent 30%)' }} />
      <div className="pointer-events-none fixed inset-0" style={{ background: 'linear-gradient(180deg,rgba(255,255,255,0.025),transparent 25%,transparent 75%,rgba(255,255,255,0.012)100%)' }} />

      {/* Desktop sidebar */}
      <aside className={`fixed inset-y-4 left-4 z-40 hidden overflow-hidden rounded-[1.6rem] border border-white/[0.08] bg-[#08101f]/90 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-300 xl:flex ${sidebarCollapsed ? 'w-[88px]' : 'w-[280px]'}`}>
        <div className="flex h-full w-full flex-col gap-4 p-4">
          {/* Logo */}
          <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
            <div className={`flex items-center gap-3 ${sidebarCollapsed ? 'flex-col' : ''}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[13px] font-black text-[#050816]">CA</span>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">EduBot</p>
                  <p className="text-sm font-semibold text-white/90">Admin</p>
                </div>
              )}
            </div>
          </div>

          {!sidebarCollapsed && (
            <button onClick={() => setSidebarCollapsed(true)} className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.05] text-white/60 transition hover:bg-white/[0.10]">
              <IconChevronLeft className="h-4 w-4" />
            </button>
          )}
          {sidebarCollapsed && (
            <button onClick={() => setSidebarCollapsed(false)} className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.05] text-white/60 transition hover:bg-white/[0.10] mx-auto">
              <IconChevronRight className="h-4 w-4" />
            </button>
          )}

          {/* Nav */}
          <nav className="flex flex-1 flex-col gap-1.5">
            {([
              ['Overview', '#overview', IconActivity],
              ['Users', '#users', IconUsers],
              ['Subjects', '#subjects', IconBook],
              ['Documents', '#documents', IconFileDescription],
              ['Schedules', '#schedules', IconCalendarEvent],
              ['Settings', '#settings', IconShieldCheck],
            ] as const).map(([label, href, Icon]) => (
              <a key={href} href={href} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white ${sidebarCollapsed ? 'justify-center' : ''}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/50 transition group-hover:border-white/[0.15] group-hover:bg-white/[0.08] group-hover:text-white/80">
                  <Icon className="h-4 w-4" />
                </span>
                {!sidebarCollapsed && <span>{label}</span>}
              </a>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <p className="text-xs text-white/35">System health</p>
                <p className="mt-1 text-sm font-medium text-white/60">{hasFailure ? 'Needs attention' : 'All systems operational'}</p>
              </div>
              <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-medium text-white/50 transition hover:border-red-400/30 hover:bg-red-400/05 hover:text-red-300">
                <IconLogout className="h-4 w-4" /> Logout
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-30 bg-black/55 backdrop-blur-sm xl:hidden" onClick={() => setMobileOpen(false)} />
          <aside className="fixed inset-y-4 left-4 z-40 flex w-[280px] overflow-hidden rounded-[1.6rem] border border-white/[0.08] bg-[#08101f]/95 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl xl:hidden">
            <div className="flex h-full w-full flex-col gap-4 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[13px] font-black text-[#050816]">CA</span>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">EduBot</p>
                    <p className="text-sm font-semibold text-white/90">Admin</p>
                  </div>
                </div>
                <button onClick={() => setMobileOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.05] text-white/60 transition hover:bg-white/[0.10]">
                  <IconX className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex flex-1 flex-col gap-1.5">
                {([
                  ['Overview', '#overview', IconActivity],
                  ['Users', '#users', IconUsers],
                  ['Subjects', '#subjects', IconBook],
                  ['Documents', '#documents', IconFileDescription],
                  ['Schedules', '#schedules', IconCalendarEvent],
                ] as const).map(([label, href, Icon]) => (
                  <a key={href} href={href} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/50"><Icon className="h-4 w-4" /></span>
                    <span>{label}</span>
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        </>
      )}

      {/* Main */}
      <main className="relative z-10 min-h-screen px-4 py-6 lg:px-6 xl:pl-[312px]">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">

          {/* Header */}
          <header className="glass-card flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex h-9 items-center rounded-full border border-violet-400/30 bg-violet-400/10 px-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-violet-300">Admin Console</span>
                <span className="inline-flex h-9 items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 text-xs font-medium text-violet-200">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-50" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-400" />
                  </span>
                  System admin
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">Control Center</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">Manage users, subjects, documents, and exam data from one centralized command center.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 self-start">
              <button onClick={() => setMobileOpen(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/[0.10] bg-white/[0.05] px-4 text-sm font-medium text-white/80 transition hover:bg-white/[0.10] xl:hidden">
                <IconActivity className="h-4 w-4" /> Menu
              </button>
              <button onClick={() => setImportOpen(true)} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-semibold text-[#050816] transition hover:bg-white/90">
                <IconUpload className="h-4 w-4" /> Import Excel
              </button>
              <button onClick={handleLogout} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/[0.10] bg-white/[0.05] px-4 text-sm font-semibold text-white/55 transition hover:bg-white/[0.10]">
                <IconLogout className="h-4 w-4" /> Logout
              </button>
            </div>
          </header>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            <StatCard label="Total Users" value={stats.users}    icon={IconUsers}           accent="violet" />
            <StatCard label="Teachers"    value={stats.teachers} icon={IconTrendingUp}       accent="sky" />
            <StatCard label="Students"    value={stats.students} icon={IconUsers}           accent="green" />
            <StatCard label="Subjects"    value={stats.subjects} icon={IconBook}            accent="violet" />
            <StatCard label="Documents"   value={stats.docs}    icon={IconFileDescription}  accent="amber" />
          </div>

          {/* Activity + System Status */}
          <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="glass-card p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10"><IconActivity className="h-4 w-4 text-violet-300" /></span>
                <div>
                  <h2 className="text-[15px] font-semibold text-white">Recent Activity</h2>
                  <p className="text-xs text-white/40">Latest changes across all resources</p>
                </div>
              </div>
              <div className="space-y-2">
                {activityItems.map((item, i) => <ActivityItem key={i} title={item.title} meta={item.meta} dot={item.dot} />)}
                {activityItems.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/[0.07] py-6 text-center text-sm text-white/30">No activity yet.</div>
                )}
              </div>
            </div>

            <div className="glass-card p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10"><IconShieldCheck className="h-4 w-4 text-violet-300" /></span>
                <div>
                  <h2 className="text-[15px] font-semibold text-white">System Status</h2>
                  <p className="text-xs text-white/40">Health indicators</p>
                </div>
              </div>
              <div className="space-y-2">
                {([
                  { label: 'Backend sync', ok: !hasFailure, desc: 'Dashboard data from live endpoints' },
                  { label: 'Import workflow', ok: true, desc: 'Excel upload via modal action' },
                  { label: 'Content coverage', ok: true, desc: `${stats.subjects} subjects tracked` },
                  { label: 'Quiz schedules', ok: true, desc: `${schedules.length} schedules configured` },
                ] as const).map(({ label, ok, desc }) => (
                  <div key={label} className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">{label}</p>
                      <p className="mt-0.5 text-xs text-white/40">{desc}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${
                      ok ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                    }`}>{ok ? 'Healthy' : 'Needs attention'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Data Table */}
          <section id="users" className="glass-card overflow-hidden p-5">
            <div className="mb-5 flex flex-col gap-4 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Data Management</h2>
                <p className="mt-1 text-sm text-white/50">Toggle between users and subjects tables</p>
              </div>
              <div className="flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-1">
                {(['users', 'subjects'] as const).map(mode => (
                  <button key={mode} onClick={() => setTableMode(mode)}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium capitalize transition ${
                      tableMode === mode ? 'bg-white text-[#050816]' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
                    }`}>
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/[0.08]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] bg-white/[0.02]">
                    {tableHeaders.map(h => (
                      <th key={h} className="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.slice(0, 8).map((row, i) => (
                    <tr key={`row-${i}`} className={`border-b border-white/[0.04] ${i % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.01]'} hover:bg-white/[0.04] transition`}>
                      {row.map((cell, j) => (
                        <td key={`cell-${j}`} className="px-5 py-4">
                          {j === 2 && tableMode === 'users' ? (
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${ROLE_BORDER[cell as string] ?? ROLE_BORDER.ADMIN}`}>{cell}</span>
                          ) : j === 3 && tableMode === 'users' ? (
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                              cell === 'Active' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${cell === 'Active' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                              {cell}
                            </span>
                          ) : (
                            <span className="text-white/75">{cell}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {tableRows.length === 0 && (
                    <tr><td colSpan={tableHeaders.length} className="px-5 py-8 text-center text-white/35">No records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Documents + Schedules */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div id="documents" className="glass-card p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10"><IconFileDescription className="h-4 w-4 text-amber-300" /></span>
                <div>
                  <h2 className="text-[15px] font-semibold text-white">Recent Documents</h2>
                  <p className="text-xs text-white/40">{documents.length} total uploads</p>
                </div>
              </div>
              <div className="space-y-2">
                {documents.slice(0, 5).map(d => (
                  <div key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{d.title}</p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5">{d.file_type}</span>
                        {formatDate(d.created_at)}
                      </p>
                    </div>
                    <IconChevronRight className="h-4 w-4 shrink-0 text-white/20" />
                  </div>
                ))}
              </div>
            </div>

            <div id="schedules" className="glass-card p-5">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10"><IconCalendarEvent className="h-4 w-4 text-violet-300" /></span>
                <div>
                  <h2 className="text-[15px] font-semibold text-white">Exam Schedules</h2>
                  <p className="text-xs text-white/40">{schedules.length} scheduled exams</p>
                </div>
              </div>
              <div className="space-y-2">
                {schedules.slice(0, 5).map(s => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{s.title}</p>
                      <p className="mt-0.5 text-xs text-white/40">{s.exam_date}</p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      s.exam_type === 'FINAL' ? 'border-violet-400/30 bg-violet-400/10 text-violet-300' : 'border-sky-400/30 bg-sky-400/10 text-sky-300'
                    }`}>{s.exam_type}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sync notes */}
          <div className="glass-card flex items-start gap-3 p-5">
            <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-white/30" />
            <div className="flex flex-wrap gap-2">
              {notes.map((note, i) => (
                <span key={i} className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  note.includes('error') || note.includes('failed') ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-white/[0.06] bg-white/[0.03] text-white/50'
                }`}>{note}</span>
              ))}
            </div>
          </div>

        </div>
      </main>

      <ImportModal
        open={importOpen}
        onClose={() => { setImportOpen(false); setImportMessage(''); setImportFile(null) }}
        onSubmit={handleImport}
        file={importFile}
        onFileChange={setImportFile}
        message={importMessage}
        loading={importLoading}
      />
    </div>
  )
}
