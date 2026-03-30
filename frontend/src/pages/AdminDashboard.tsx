import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode, SVGProps } from 'react'
import { Navigate } from 'react-router-dom'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiUpload } from '../lib/dashboardApi'

interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
  is_active?: boolean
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
}

interface ScheduleItem {
  id: number
  title: string
  exam_type: string
  exam_date: string
  subject: number
}

type TableMode = 'users' | 'subjects'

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

type IconProps = SVGProps<SVGSVGElement>

function SvgIcon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      {children}
    </svg>
  )
}

function DashboardIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 5.5h6v6H4z" />
      <path d="M14 5.5h6v3h-6z" />
      <path d="M14 11.5h6v7H14z" />
      <path d="M4 13.5h6v5H4z" />
    </SvgIcon>
  )
}

function UsersIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="9" cy="8" r="2.5" />
      <circle cx="16.5" cy="9.5" r="2" />
      <path d="M4.5 18.5c.7-2.8 2.7-4.5 4.5-4.5s3.8 1.7 4.5 4.5" />
      <path d="M13.5 18.5c.5-2.1 2-3.4 3.5-3.4 1.2 0 2.4.7 3.1 2" />
    </SvgIcon>
  )
}

function UserIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="8" r="3" />
      <path d="M5.5 19c.9-3.1 3.4-5 6.5-5s5.6 1.9 6.5 5" />
    </SvgIcon>
  )
}

function BookIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M7 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10.5A2 2 0 0 0 16.5 15H7z" />
      <path d="M7 5.5A2 2 0 0 0 5 7.5V18a1 1 0 0 0 1 1h10.5" />
      <path d="M7.5 9h5" />
    </SvgIcon>
  )
}

function FileIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M7 4.5h6.5L18 9v10.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1z" />
      <path d="M13.5 4.5V9H18" />
    </SvgIcon>
  )
}

function SchoolIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3.5 10 12 5l8.5 5L12 15 3.5 10Z" />
      <path d="M6 11.5V15c0 1.9 2.7 3.5 6 3.5s6-1.6 6-3.5v-3.5" />
      <path d="M19 10.2V15" />
    </SvgIcon>
  )
}

function SettingsIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 5.5v2" />
      <path d="M12 16.5v2" />
      <path d="M5.5 12h2" />
      <path d="M16.5 12h2" />
      <path d="M7.2 7.2l1.4 1.4" />
      <path d="M15.4 15.4l1.4 1.4" />
      <path d="M16.8 7.2l-1.4 1.4" />
      <path d="M7.2 16.8l1.4-1.4" />
    </SvgIcon>
  )
}

function ChevronIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M9 6.5 14.5 12 9 17.5" />
    </SvgIcon>
  )
}

function MenuIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </SvgIcon>
  )
}

function UploadIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 16V4.5" />
      <path d="m7.5 8.5 4.5-4 4.5 4" />
      <path d="M5.5 19.5h13" />
    </SvgIcon>
  )
}

function CloseIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </SvgIcon>
  )
}

const LayoutDashboard = DashboardIcon
const UsersRound = UsersIcon
const UserRound = UserIcon
const BookOpen = BookIcon
const FileText = FileIcon
const School = SchoolIcon
const Settings2 = SettingsIcon
const ChevronRight = ChevronIcon
const Menu = MenuIcon
const Upload = UploadIcon
const X = CloseIcon

const IconLayoutDashboard = DashboardIcon
const IconUsers = UsersIcon
const IconUser = UserIcon
const IconBook = BookIcon
const IconFileText = FileIcon
const IconSchool = SchoolIcon
const IconSettings2 = SettingsIcon
const IconChevronRight = ChevronIcon
const IconMenu2 = MenuIcon
const IconUpload = UploadIcon
const IconX = CloseIcon

const navItems = [
  { label: 'Overview', href: '#overview', icon: IconLayoutDashboard },
  { label: 'Users', href: '#users', icon: IconUsers },
  { label: 'Subjects', href: '#subjects', icon: IconBook },
  { label: 'Documents', href: '#documents', icon: IconFileText },
  { label: 'Quiz', href: '#quiz', icon: IconSchool },
  { label: 'Settings', href: '#settings', icon: IconSettings2 },
] as const

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [notes, setNotes] = useState<string[]>([])
  const [tableMode, setTableMode] = useState<TableMode>('users')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState('')
  const [importLoading, setImportLoading] = useState(false)

  const currentRole = getAuthRole()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== 'ADMIN') {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  useEffect(() => {
    void loadDashboardData()
  }, [])

  async function loadDashboardData() {
    const results = await Promise.all([
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
    ])

    const [usersResult, subjectsResult, enrollmentsResult, documentsResult, schedulesResult] = results

    setUsers(usersResult.data ?? fallbackUsers)
    setSubjects(subjectsResult.data ?? fallbackSubjects)
    setDocuments(documentsResult.data ?? fallbackDocuments)
    setSchedules(schedulesResult.data ?? fallbackSchedules)

    setNotes([
      usersResult.error ? `Users sync failed: ${usersResult.error}` : 'Users synced from backend',
      subjectsResult.error ? `Subjects sync failed: ${subjectsResult.error}` : 'Subjects synced from backend',
      enrollmentsResult.error ? `Enrollments sync failed: ${enrollmentsResult.error}` : 'Enrollments synced from backend',
      documentsResult.error ? `Documents sync failed: ${documentsResult.error}` : 'Documents synced from backend',
      schedulesResult.error ? `Quiz schedule sync failed: ${schedulesResult.error}` : 'Quiz schedules synced from backend',
    ])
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

  const activityItems = useMemo(() => {
    const recentDocuments = documents.slice(0, 2).map((document) => ({
      title: document.title,
      meta: `Document • ${document.file_type}`,
      tone: 'success' as const,
    }))
    const recentSubjects = subjects.slice(0, 2).map((subject) => ({
      title: subject.subject_name,
      meta: `${subject.subject_code} • ${subject.active_students_count ?? 0} students`,
      tone: 'info' as const,
    }))
    const recentUsers = users.slice(0, 1).map((user) => ({
      title: user.full_name,
      meta: `${user.role} account • ${user.is_active ? 'active' : 'inactive'}`,
      tone: user.is_active ? ('success' as const) : ('warning' as const),
    }))

    return [...recentDocuments, ...recentSubjects, ...recentUsers].slice(0, 5)
  }, [documents, subjects, users])

  const systemStatus = useMemo(
    () => [
      {
        title: 'Backend sync',
        status: notes.some((note) => note.includes('failed')) ? 'Needs attention' : 'Healthy',
        tone: notes.some((note) => note.includes('failed')) ? ('warning' as const) : ('success' as const),
        description: 'Dashboard data is loading from live endpoints with fallbacks when needed.',
      },
      {
        title: 'Import workflow',
        status: 'Ready',
        tone: 'success' as const,
        description: 'Excel upload is available as a modal action, not an inline form.',
      },
      {
        title: 'Content coverage',
        status: `${stats.subjects} subjects`,
        tone: 'info' as const,
        description: 'Subjects and documents are summarized once to avoid duplicate dashboard blocks.',
      },
      {
        title: 'Quiz readiness',
        status: `${schedules.length} schedules`,
        tone: 'info' as const,
        description: 'Quiz and exam data stay visible without crowding the main overview.',
      },
    ],
    [notes, schedules.length, stats.subjects]
  )

  const tableRows = useMemo(() => {
    if (tableMode === 'users') {
      return users.map((user) => [user.full_name || user.email, user.email, user.role, user.is_active ? 'Active' : 'Inactive'])
    }

    return subjects.map((subject) => [
      subject.subject_code,
      subject.subject_name,
      String(subject.credits),
      String(subject.active_students_count ?? 0),
    ])
  }, [subjects, tableMode, users])

  const tableHeaders = tableMode === 'users'
    ? ['Name', 'Email', 'Role', 'Status']
    : ['Code', 'Subject', 'Credits', 'Students']

  async function handleImportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!importFile) {
      setImportMessage('Choose an Excel file first.')
      return
    }

    setImportLoading(true)
    setImportMessage('')

    const formData = new FormData()
    formData.append('file', importFile)

    const result = await apiUpload<{ message?: string; imported?: Record<string, number> }>('/subjects/import-excel/', formData)

    if (result.error || !result.data) {
      setImportMessage(result.error ?? 'Import failed')
    } else {
      setImportMessage(result.data.message ?? 'Import completed successfully')
      setImportFile(null)
      await loadDashboardData()
    }

    setImportLoading(false)
  }

  return (
    <div id="overview" className="min-h-screen bg-[#050816] text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.14),_transparent_30%),radial-gradient(circle_at_85%_10%,_rgba(99,102,241,0.11),_transparent_24%),radial-gradient(circle_at_bottom,_rgba(16,185,129,0.08),_transparent_28%)]" />
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),transparent_25%,transparent_75%,rgba(255,255,255,0.02))]" />

      <aside
        className={[
          'fixed inset-y-4 left-4 z-40 hidden overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#08101f]/90 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-[width] duration-300 xl:flex',
          sidebarCollapsed ? 'w-[92px]' : 'w-[288px]',
        ].join(' ')}
      >
        <div className="flex h-full w-full flex-col gap-4 p-4">
          <div className={sidebarCollapsed ? 'flex flex-col items-center gap-4' : 'flex items-center justify-between gap-4'}>
            <div className={sidebarCollapsed ? 'flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]' : 'flex items-center gap-3'}>
              {sidebarCollapsed ? 'CA' : <>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]">CA</span>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">Course Assistant</p>
                  <p className="text-sm font-semibold text-white/90">Admin</p>
                </div>
              </>}
            </div>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((current) => !current)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <IconChevronRight className={sidebarCollapsed ? 'h-4 w-4' : 'h-4 w-4 rotate-180'} />
            </button>
          </div>

          <nav className="flex flex-1 flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon

              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={[
                    'group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition hover:bg-white/8',
                    sidebarCollapsed ? 'justify-center' : 'justify-start',
                  ].join(' ')}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/80 transition group-hover:bg-white/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  {!sidebarCollapsed ? <span className="font-medium text-white/80">{item.label}</span> : null}
                </a>
              )
            })}
          </nav>

          {!sidebarCollapsed ? (
            <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4 text-sm text-white/65">
              Minimal navigation, live content, and one import action. Everything else stays in the main canvas.
            </div>
          ) : null}
        </div>
      </aside>

      {sidebarOpen ? (
        <>
          <div className="fixed inset-0 z-30 bg-black/55 backdrop-blur-sm xl:hidden" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed inset-y-4 left-4 z-40 flex w-[288px] overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#08101f]/95 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl xl:hidden">
            <div className="flex h-full w-full flex-col gap-4 p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-[#050816]">CA</span>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.35em] text-white/35">Course Assistant</p>
                    <p className="text-sm font-semibold text-white/90">Admin</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex flex-1 flex-col gap-2">
                {navItems.map((item) => {
                  const Icon = item.icon

                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium text-white/80 transition hover:bg-white/8"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/80">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>{item.label}</span>
                    </a>
                  )
                })}
              </nav>
            </div>
          </aside>
        </>
      ) : null}

      <main className="relative z-10 min-h-screen px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6" style={{ paddingLeft: sidebarCollapsed ? '92px' : '288px' }}>
          <header className="flex flex-col gap-4 rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.34em] text-white/35">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Overview
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Admin Dashboard</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">
                Manage users, teachers, students, subjects, documents, and quiz data from one clean command center.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((current) => !current)}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/80 transition hover:bg-white/10 xl:hidden"
              >
                <Menu className="mr-2 h-4 w-4" />
                Menu
              </button>
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90"
              >
                <Upload className="mr-2 h-4 w-4" />
                Import Excel
              </button>
            </div>
          </header>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Users" value={stats.users} icon={UserRound} />
            <StatCard label="Teachers" value={stats.teachers} icon={School} />
            <StatCard label="Students" value={stats.students} icon={UsersRound} />
            <StatCard label="Subjects" value={stats.subjects} icon={BookOpen} />
            <StatCard label="Documents" value={stats.docs} icon={FileText} />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <Panel title="Recent Activity" description="The last backend sync events and content changes in one compact feed.">
              <div className="space-y-3">
                {activityItems.map((item) => (
                  <ActivityRow key={`${item.title}-${item.meta}`} title={item.title} meta={item.meta} tone={item.tone} />
                ))}
                {activityItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-sm text-white/50">
                    No activity yet.
                  </div>
                ) : null}
              </div>
            </Panel>

            <Panel title="System Status" description="Health signals that matter, without repeating the same numbers everywhere.">
              <div className="grid gap-3">
                {systemStatus.map((item) => (
                  <StatusRow key={item.title} title={item.title} status={item.status} description={item.description} tone={item.tone} />
                ))}
              </div>
            </Panel>
          </section>

          <section id="users" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
            <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">Data Table</h2>
                <p className="mt-1 text-sm text-white/55">Show one table at a time to keep the page easy to scan.</p>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 p-1">
                <SegmentButton active={tableMode === 'users'} onClick={() => setTableMode('users')}>
                  Users
                </SegmentButton>
                <SegmentButton active={tableMode === 'subjects'} onClick={() => setTableMode('subjects')}>
                  Subjects
                </SegmentButton>
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#09111f]/80">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-xs uppercase tracking-[0.18em] text-white/40">
                  <tr>
                    {tableHeaders.map((header) => (
                      <th key={header} className="px-4 py-3 font-medium">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.length > 0 ? (
                    tableRows.slice(0, 8).map((row, index) => (
                      <tr key={`${row.join('-')}-${index}`} className="border-t border-white/8">
                        {row.map((cell) => (
                          <td key={cell} className="px-4 py-4 text-white/78">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-5 text-white/45" colSpan={tableHeaders.length}>
                        No records available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section id="documents" className="grid gap-6 lg:grid-cols-2">
            <Panel title="Documents" description="Recent uploads and available knowledge assets.">
              <div className="space-y-3">
                {documents.slice(0, 4).map((document) => (
                  <CompactRow
                    key={document.id}
                    title={document.title}
                    meta={`${document.file_type} • ${formatDate(document.created_at)}`}
                  />
                ))}
              </div>
            </Panel>

            <Panel id="quiz" title="Quiz" description="Schedule coverage and exam-related data.">
              <div className="space-y-3">
                {schedules.slice(0, 4).map((schedule) => (
                  <CompactRow
                    key={schedule.id}
                    title={schedule.title}
                    meta={`${schedule.exam_type} • ${schedule.exam_date}`}
                  />
                ))}
              </div>
            </Panel>
          </section>

          <section id="settings" className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 text-sm text-white/60 shadow-[0_14px_45px_rgba(0,0,0,0.16)] backdrop-blur-xl sm:p-6">
            Sidebar collapse, import modal, and responsive tables are already wired into this layout.
          </section>
        </div>
      </main>

      {importOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[1.6rem] border border-white/10 bg-[#08101f] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.32em] text-white/35">Import Excel</p>
                <h2 className="mt-2 text-xl font-semibold text-white">Upload a spreadsheet</h2>
                <p className="mt-1 text-sm text-white/55">Use this modal to import teachers, students, or subject data.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setImportOpen(false)
                  setImportMessage('')
                  setImportFile(null)
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleImportSubmit}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-white/75">Excel file</span>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(event) => setImportFile(event.target.files?.[0] ?? null)}
                  className="block w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white file:mr-4 file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#050816]"
                />
              </label>

              {importMessage ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white/70">
                  {importMessage}
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setImportOpen(false)
                    setImportMessage('')
                    setImportFile(null)
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/75 transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importLoading}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {importLoading ? 'Importing...' : 'Start import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: typeof UserRound
}) {
  return (
    <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.32em] text-white/35">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

function Panel({
  title,
  description,
  children,
  id,
}: {
  title: string
  description: string
  children: ReactNode
  id?: string
}) {
  return (
    <section id={id} className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-white/55">{description}</p>
      </div>
      {children}
    </section>
  )
}

function ActivityRow({ title, meta, tone }: { title: string; meta: string; tone: 'success' | 'warning' | 'info' }) {
  const toneClasses = {
    success: 'bg-emerald-400',
    warning: 'bg-amber-400',
    info: 'bg-sky-400',
  }

  return (
    <div className="flex items-start gap-3 rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <span className={[ 'mt-1 h-2.5 w-2.5 rounded-full', toneClasses[tone] ].join(' ')} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{meta}</p>
      </div>
      <IconChevronRight className="mt-1 h-4 w-4 shrink-0 text-white/25" />
    </div>
  )
}

function StatusRow({
  title,
  status,
  description,
  tone,
}: {
  title: string
  status: string
  description: string
  tone: 'success' | 'warning' | 'info'
}) {
  const toneClasses = {
    success: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
    warning: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
    info: 'border-sky-400/20 bg-sky-400/10 text-sky-100',
  }

  return (
    <div className="rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          <p className="mt-1 text-sm text-white/55">{description}</p>
        </div>
        <span className={['shrink-0 rounded-full border px-3 py-1 text-xs font-medium', toneClasses[tone]].join(' ')}>
          {status}
        </span>
      </div>
    </div>
  )
}

function CompactRow({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <div>
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{meta}</p>
      </div>
      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/45">
        Live
      </span>
    </div>
  )
}

function SegmentButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex h-10 items-center justify-center rounded-2xl px-4 text-sm font-medium transition',
        active ? 'bg-white text-[#050816]' : 'text-white/60 hover:bg-white/8 hover:text-white',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
