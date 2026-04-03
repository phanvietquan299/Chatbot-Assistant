import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiUpload } from '../lib/dashboardApi'
import {
  ActivityIcon,
  ActivityRow,
  adminNavItems,
  BellIcon,
  BookIcon as BookOpen,
  CloseIcon as X,
  CompactRow,
  DataTable,
  DatabaseIcon,
  FileIcon as FileText,
  formatDate,
  ImportModal,
  MenuIcon as Menu,
  SectionCard,
  SegmentButton,
  ShieldIcon,
  StatCard,
  StatusRow,
  TableHeader,
  TrendingUpIcon,
  UploadIcon as Upload,
  UserIcon as UserRound,
  UsersIcon as UsersRound,
} from '../components/admin/AdminDashboardParts'

// ─── Types ─────────────────────────────────────────────────────────────────────

interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
  is_active?: boolean
  created_at?: string
}

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits: number
  is_active: boolean
  teachers?: number[]
  active_students_count?: number
}

interface EnrollmentItem {
  id: number
  subject: number
  student: number
  status: string
  grade: number | null
}

interface DocumentItem {
  id: number
  title: string
  file_type: string
  subject: number
  created_at: string
  is_indexed?: boolean
}

interface ScheduleItem {
  id: number
  title: string
  exam_type: string
  exam_date: string
  subject: number
}

// ─── Fallbacks ──────────────────────────────────────────────────────────────────

const fallbackUsers: UserItem[] = [
  { id: 1, email: 'admin@demo.local', role: 'ADMIN', full_name: 'System Admin', is_active: true, created_at: new Date().toISOString() },
  { id: 2, email: 'teacher@demo.local', role: 'TEACHER', full_name: 'Nguyen Van Teacher', is_active: true, created_at: new Date().toISOString() },
  { id: 3, email: 'student@demo.local', role: 'STUDENT', full_name: 'Le Thi Student', is_active: true, created_at: new Date().toISOString() },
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

// ─── Role Badges ───────────────────────────────────────────────────────────────

const roleBadge: Record<string, string> = {
  ADMIN: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
  TEACHER: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
  STUDENT: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [syncNotes, setSyncNotes] = useState<string[]>([])
  const [tableMode, setTableMode] = useState<'users' | 'subjects'>('users')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [importLoading, setImportLoading] = useState(false)

  const currentRole = getAuthRole()

  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'ADMIN') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  useEffect(() => { void loadDashboardData() }, [])

  async function loadDashboardData() {
    const [usersResult, subjectsResult, enrollmentsResult, documentsResult, schedulesResult] = await Promise.all([
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
    ])

    setUsers(usersResult.data ?? fallbackUsers)
    setSubjects(subjectsResult.data ?? fallbackSubjects)
    setDocuments(documentsResult.data ?? fallbackDocuments)
    setSchedules(schedulesResult.data ?? fallbackSchedules)

    setSyncNotes([
      usersResult.error ? `Users: ${usersResult.error}` : 'Users — synced',
      subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects — synced',
      enrollmentsResult.error ? `Enrollments: ${enrollmentsResult.error}` : 'Enrollments — synced',
      documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents — synced',
      schedulesResult.error ? `Schedules: ${schedulesResult.error}` : 'Schedules — synced',
    ])
  }

  const stats = useMemo(() => ({
    users: users.length,
    teachers: users.filter((u) => u.role === 'TEACHER').length,
    students: users.filter((u) => u.role === 'STUDENT').length,
    subjects: subjects.length,
    docs: documents.length,
  }), [users, subjects, documents])

  const recentActivity = useMemo(() => {
    const items = [
      ...documents.slice(0, 3).map((d) => ({
        title: d.title,
        meta: `${d.file_type} · ${formatDate(d.created_at)}`,
        tone: 'info' as const,
      })),
      ...subjects.slice(0, 2).map((s) => ({
        title: s.subject_name,
        meta: `${s.subject_code} · ${s.active_students_count ?? 0} enrolled`,
        tone: 'success' as const,
      })),
      ...users.slice(0, 2).map((u) => ({
        title: u.full_name || u.email,
        meta: `${u.role} · ${u.is_active ? 'Active' : 'Inactive'}`,
        tone: u.is_active ? ('success' as const) : ('warning' as const),
      })),
    ]
    return items.slice(0, 6)
  }, [documents, subjects, users])

  const systemStatus = useMemo(() => {
    const failed = syncNotes.some((n) => n.includes(': '))
    return [
      { label: 'Backend sync', value: failed ? 'Partial' : 'Healthy', tone: failed ? ('warning' as const) : ('success' as const), description: 'Dashboard data loaded from live endpoints.' },
      { label: 'Database', value: 'PostgreSQL', tone: 'success' as const, description: 'Relational data store operational.' },
      { label: 'Vector DB', value: 'ChromaDB', tone: 'info' as const, description: 'Document embeddings and RAG ready.' },
      { label: 'Import', value: 'Excel', tone: 'info' as const, description: 'Bulk data import via spreadsheet.' },
    ]
  }, [syncNotes])

  async function handleImportSubmit() {
    if (!importFile) { setImportMessage('Please select a file first.'); return }
    setImportLoading(true)
    setImportMessage('')
    const formData = new FormData()
    formData.append('file', importFile)
    const result = await apiUpload<{ message?: string }>('/subjects/import-excel/', formData)
    if (result.error || !result.data) {
      setImportMessage(result.error ?? 'Import failed. Please check the file format.')
    } else {
      setImportMessage(result.data.message ?? 'Import completed successfully.')
      setImportFile(null)
      await loadDashboardData()
    }
    setImportLoading(false)
  }

  const sidebarWidth = sidebarCollapsed ? '0px' : '0px' // width managed by class

  return (
    <div className="min-h-screen bg-[#06090f] text-white">

      {/* ── Background Atmosphere ─────────────────────────────────────── */}
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(99,102,241,0.13),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_85%_60%,rgba(56,189,248,0.07),transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0,transparent_40%,transparent_60%,rgba(255,255,255,0.01)_100%)]" />
      </div>

      {/* ── Fixed Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={[
          'fixed left-3 top-3 bottom-3 z-40 hidden flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#080d1a]/95 shadow-2xl backdrop-blur-xl transition-all duration-300 xl:flex',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]',
        ].join(' ')}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 border-b border-white/[0.06] p-4 ${sidebarCollapsed ? 'justify-center' : ''}`}>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 font-black text-white shadow-lg shadow-indigo-500/30">
            CA
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/30">EduBot</p>
              <p className="text-sm font-bold text-white/90">Admin</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {adminNavItems.map((item) => {
            const Icon = item.icon
            return (
              <a
                key={item.href}
                href={item.href}
                className={[
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  sidebarCollapsed ? 'justify-center' : '',
                  'text-white/40 hover:bg-white/[0.05] hover:text-white/80',
                ].join(' ')}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-white/50 transition-all duration-200 group-hover:border-white/15 group-hover:bg-white/[0.06] group-hover:text-white/80">
                  <Icon className="h-4 w-4" />
                </span>
                {!sidebarCollapsed && <span className="text-[13px]">{item.label}</span>}
              </a>
            )
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="border-t border-white/[0.06] p-3">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-white/35 transition hover:bg-white/[0.05] hover:text-white/60"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03]">
              <svg className={`h-3.5 w-3.5 transition-transform duration-300 ${sidebarCollapsed ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </span>
            {!sidebarCollapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* ── Mobile Sidebar Overlay ─────────────────────────────────────── */}
      {sidebarOpen && (
        <>
          <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm xl:hidden" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed left-3 top-3 bottom-3 z-40 flex w-[264px] flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#080d1a]/98 shadow-2xl backdrop-blur-xl xl:hidden">
            <div className="flex items-center justify-between border-b border-white/[0.06] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 font-black text-white shadow-lg shadow-indigo-500/30">CA</div>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/30">EduBot</p>
                  <p className="text-sm font-bold text-white/90">Admin</p>
                </div>
              </div>
              <button type="button" onClick={() => setSidebarOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 hover:bg-white/10">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-1 p-3">
              {adminNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/40 transition hover:bg-white/[0.05] hover:text-white/80"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] text-white/50">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="text-[13px]">{item.label}</span>
                  </a>
                )
              })}
            </nav>
          </aside>
        </>
      )}

      {/* ── Main Content ───────────────────────────────────────────────── */}
      <main
        className="relative z-10 min-h-screen transition-all duration-300"
        style={{ paddingLeft: sidebarCollapsed ? '96px' : '288px' }}
      >
        <div className="mx-auto max-w-[1520px] px-5 py-6">

          {/* ── Top Bar ─────────────────────────────────────────────────── */}
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/30">
                <span className="inline-flex h-2 w-2 items-center justify-center rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                Admin Workspace
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Dashboard</h1>
              <p className="mt-1.5 max-w-xl text-sm text-white/45">
                Manage users, subjects, documents, and quiz data from a unified command center.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Notification hint */}
              <div className="hidden items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2 text-xs text-white/35 sm:flex">
                <BellIcon className="h-3.5 w-3.5" />
                <span>{stats.users + stats.students} total users</span>
              </div>

              {/* Mobile menu */}
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex h-11 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 text-sm font-medium text-white/60 transition hover:bg-white/[0.06] xl:hidden"
              >
                <Menu className="h-4 w-4" />
                Menu
              </button>

              {/* Import CTA */}
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#06090f] shadow-lg shadow-white/10 transition hover:bg-white/95 active:scale-[0.98]"
              >
                <Upload className="h-4 w-4" />
                Import Excel
              </button>
            </div>
          </header>

          {/* ── Stat Cards ─────────────────────────────────────────────── */}
          <section id="overview" className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Users" value={stats.users} icon={UsersRound} trend={`${stats.teachers + stats.students} members`} trendUp />
            <StatCard label="Teachers" value={stats.teachers} icon={UserRound} trend="Active" trendUp />
            <StatCard label="Students" value={stats.students} icon={UsersRound} trend="Enrolled" trendUp />
            <StatCard label="Subjects" value={stats.subjects} icon={BookOpen} trend="Active" trendUp />
            <StatCard label="Documents" value={stats.docs} icon={FileText} trend="Indexed" trendUp />
          </section>

          {/* ── Row 2: Activity + Status + Overview Icons ─────────────── */}
          <section className="mb-7 grid gap-5 xl:grid-cols-[1fr_1fr_0.5fr]">

            {/* Recent Activity */}
            <SectionCard title="Recent Activity" description="Latest changes across the platform.">
              <div className="space-y-2.5">
                {recentActivity.map((item, i) => (
                  <ActivityRow key={i} title={item.title} meta={item.meta} tone={item.tone} />
                ))}
                {recentActivity.length === 0 && (
                  <p className="py-6 text-center text-sm text-white/30">No activity recorded yet.</p>
                )}
              </div>
            </SectionCard>

            {/* System Status */}
            <SectionCard title="System Status" description="Health signals from the platform.">
              <div className="space-y-2">
                {systemStatus.map((item, i) => (
                  <StatusRow key={i} label={item.label} value={item.value} tone={item.tone} description={item.description} />
                ))}
              </div>
            </SectionCard>

            {/* Platform Stats */}
            <SectionCard title="Platform" description="Quick counts.">
              <div className="space-y-2">
                <CompactRow title="Chat Sessions" meta="Live conversations" badge="Active" badgeTone="success" />
                <CompactRow title="Enrollments" meta="Total course entries" badge={`${stats.teachers + stats.students}`} badgeTone="info" />
                <CompactRow title="Exam Schedules" meta="Planned assessments" badge={`${schedules.length}`} badgeTone="info" />
                <CompactRow title="Sync Status" meta="Last sync" badge="OK" badgeTone="success" />
              </div>
            </SectionCard>
          </section>

          {/* ── Data Table ──────────────────────────────────────────────── */}
          <section id="users" className="mb-7 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 shadow-xl backdrop-blur-sm">
            <TableHeader
              title="Data Records"
              description="View and manage system records."
              tabs={
                <div className="flex rounded-lg border border-white/[0.07] bg-white/[0.03] p-0.5">
                  <SegmentButton active={tableMode === 'users'} onClick={() => setTableMode('users')}>Users</SegmentButton>
                  <SegmentButton active={tableMode === 'subjects'} onClick={() => setTableMode('subjects')}>Subjects</SegmentButton>
                </div>
              }
            />

            {tableMode === 'users' ? (
              <DataTable
                data={users}
                columns={[
                  {
                    key: 'full_name',
                    header: 'Name',
                    render: (u) => (
                      <div>
                        <p className="font-medium text-white/85">{u.full_name || '—'}</p>
                        <p className="mt-0.5 text-xs text-white/35">{u.email}</p>
                      </div>
                    ),
                  },
                  {
                    key: 'role',
                    header: 'Role',
                    render: (u) => (
                      <span className={`inline-flex rounded-lg border px-2 py-1 text-xs font-semibold ${roleBadge[u.role] ?? 'bg-white/10 text-white/60 border-white/15'}`}>
                        {u.role}
                      </span>
                    ),
                  },
                  {
                    key: 'is_active',
                    header: 'Status',
                    render: (u) => (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${u.is_active ? 'text-emerald-400' : 'text-rose-400'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${u.is_active ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    ),
                  },
                  {
                    key: 'created_at',
                    header: 'Joined',
                    render: (u) => <span className="text-white/45">{u.created_at ? formatDate(u.created_at) : '—'}</span>,
                  },
                ]}
                maxRows={10}
              />
            ) : (
              <DataTable
                data={subjects}
                columns={[
                  { key: 'subject_code', header: 'Code' },
                  {
                    key: 'subject_name',
                    header: 'Subject',
                    render: (s) => <span className="font-medium text-white/85">{s.subject_name}</span>,
                  },
                  { key: 'credits', header: 'Credits', render: (s) => <span className="text-white/60">{s.credits}</span> },
                  {
                    key: 'active_students_count',
                    header: 'Students',
                    render: (s) => <span className="text-sky-400">{s.active_students_count ?? 0}</span>,
                  },
                  {
                    key: 'is_active',
                    header: 'Status',
                    render: (s) => (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${s.is_active ? 'text-emerald-400' : 'text-rose-400'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${s.is_active ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                        {s.is_active ? 'Active' : 'Inactive'}
                      </span>
                    ),
                  },
                ]}
                maxRows={10}
              />
            )}
          </section>

          {/* ── Row 3: Documents + Quiz ─────────────────────────────────── */}
          <section id="documents" className="mb-7 grid gap-5 lg:grid-cols-2">
            <SectionCard
              title="Documents"
              description="Recent uploads and knowledge assets."
              action={
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {documents.length} total
                </span>
              }
            >
              <div className="space-y-2">
                {documents.slice(0, 5).map((doc) => (
                  <CompactRow
                    key={doc.id}
                    title={doc.title}
                    meta={`${doc.file_type} · ${formatDate(doc.created_at)}`}
                    badge={doc.is_indexed !== false ? 'Indexed' : 'Pending'}
                    badgeTone={doc.is_indexed !== false ? 'success' : 'warning'}
                  />
                ))}
                {documents.length === 0 && (
                  <p className="py-5 text-center text-sm text-white/30">No documents uploaded yet.</p>
                )}
              </div>
            </SectionCard>

            <SectionCard
              id="quiz"
              title="Exam Schedules"
              description="Upcoming and recent exam events."
              action={
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300">
                  {schedules.length} scheduled
                </span>
              }
            >
              <div className="space-y-2">
                {schedules.slice(0, 5).map((s) => (
                  <CompactRow
                    key={s.id}
                    title={s.title}
                    meta={`${s.exam_type} · ${formatDate(s.exam_date)}`}
                    badge={s.exam_type}
                    badgeTone={s.exam_type === 'FINAL' ? 'warning' : 'info'}
                  />
                ))}
                {schedules.length === 0 && (
                  <p className="py-5 text-center text-sm text-white/30">No exam schedules yet.</p>
                )}
              </div>
            </SectionCard>
          </section>

          {/* ── Settings Placeholder ─────────────────────────────────────── */}
          <section id="settings" className="mb-8 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 shadow-xl backdrop-blur-sm">
            <TableHeader title="Settings" description="System configuration and preferences." />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SettingTile icon={<ShieldIcon className="h-5 w-5" />} label="Security" description="JWT tokens, role permissions, and access controls." />
              <SettingTile icon={<DatabaseIcon className="h-5 w-5" />} label="Data Management" description="Database sync, seed data, and import workflows." />
              <SettingTile icon={<ActivityIcon className="h-5 w-5" />} label="Activity Logs" description="Track user actions and system events." />
            </div>
          </section>

        </div>
      </main>

      {/* ── Import Modal ─────────────────────────────────────────────────── */}
      <ImportModal
        open={importOpen}
        importLoading={importLoading}
        importMessage={importMessage}
        onClose={() => { setImportOpen(false); setImportMessage(''); setImportFile(null) }}
        onSubmit={handleImportSubmit}
        onFileChange={setImportFile}
      />
    </div>
  )
}

// ─── Setting Tile ───────────────────────────────────────────────────────────────

function SettingTile({ icon, label, description }: { icon: React.ReactNode; label: string; description: string }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:bg-white/[0.04]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.04] text-white/50">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-white/80">{label}</p>
        <p className="mt-1 text-xs text-white/35">{description}</p>
      </div>
    </div>
  )
}
