import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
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

const fallbackUsers: UserItem[] = [
  { id: 1, email: 'admin@demo.local', role: 'ADMIN', full_name: 'System Admin', is_active: true },
  { id: 2, email: 'teacher@demo.local', role: 'TEACHER', full_name: 'Nguyen Van Teacher', is_active: true },
  { id: 3, email: 'student@demo.local', role: 'STUDENT', full_name: 'Le Thi Student', is_active: true },
]

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', credits: 3, is_active: true, teachers: [2], active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', credits: 4, is_active: true, teachers: [2], active_students_count: 12 },
]

const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, student: 3, status: 'ACTIVE', grade: null },
  { id: 2, subject: 2, student: 3, status: 'ACTIVE', grade: 8.7 },
]

const fallbackDocuments: DocumentItem[] = [
  { id: 1, title: 'Chapter 1 Slides', file_type: 'LECTURE', subject: 1, created_at: new Date().toISOString() },
  { id: 2, title: 'AI Lab Notes', file_type: 'REFERENCE', subject: 2, created_at: new Date().toISOString() },
]

const fallbackSchedules: ScheduleItem[] = [
  { id: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18', subject: 1 },
  { id: 2, title: 'Final AI201', exam_type: 'FINAL', exam_date: '2026-05-10', subject: 2 },
]

const adminLinks = [
  { label: 'Overview', to: '/admin', description: 'Tổng quan dashboard' },
  { label: 'Import Excel', to: '/admin#import-excel', description: 'Nhập dữ liệu từ file Excel' },
  { label: 'Users', to: '/admin#users', description: 'Tài khoản giáo viên và sinh viên' },
  { label: 'Subjects', to: '/admin#subjects', description: 'Môn học và phân công' },
  { label: 'Documents', to: '/admin#documents', description: 'Tài liệu đã upload' },
  { label: 'Exam schedules', to: '/admin#schedules', description: 'Lịch thi và phòng thi' },
]

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [notes, setNotes] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importMessage, setImportMessage] = useState<string>('')
  const [importLoading, setImportLoading] = useState(false)
  const currentRole = getAuthRole()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== 'ADMIN') {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  useEffect(() => {
    async function load() {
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
      setEnrollments(enrollmentsResult.data ?? fallbackEnrollments)
      setDocuments(documentsResult.data ?? fallbackDocuments)
      setSchedules(schedulesResult.data ?? fallbackSchedules)

      const nextNotes = [
        usersResult.error ? `Users: ${usersResult.error}` : 'Users loaded from backend',
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects loaded from backend',
        enrollmentsResult.error ? `Enrollments: ${enrollmentsResult.error}` : 'Enrollments loaded from backend',
        documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents loaded from backend',
        schedulesResult.error ? `Exam schedules: ${schedulesResult.error}` : 'Exam schedules loaded from backend',
      ]
      setNotes(nextNotes)
    }

    load()
  }, [])

  const normalizedSearch = search.trim().toLowerCase()

  const filteredUsers = useMemo(
    () => users.filter((user) => [user.full_name, user.email, user.role].join(' ').toLowerCase().includes(normalizedSearch)),
    [users, normalizedSearch]
  )

  const filteredSubjects = useMemo(
    () => subjects.filter((subject) => [subject.subject_code, subject.subject_name].join(' ').toLowerCase().includes(normalizedSearch)),
    [subjects, normalizedSearch]
  )

  const filteredEnrollments = useMemo(
    () => enrollments.filter((item) => [String(item.subject), String(item.student), item.status].join(' ').toLowerCase().includes(normalizedSearch)),
    [enrollments, normalizedSearch]
  )

  const filteredDocuments = useMemo(
    () => documents.filter((document) => [document.title, document.file_type, String(document.subject)].join(' ').toLowerCase().includes(normalizedSearch)),
    [documents, normalizedSearch]
  )

  const filteredSchedules = useMemo(
    () => schedules.filter((schedule) => [schedule.title, schedule.exam_type, schedule.exam_date].join(' ').toLowerCase().includes(normalizedSearch)),
    [schedules, normalizedSearch]
  )

  const stats = useMemo(() => ({
    users: users.length,
    teachers: users.filter((user) => user.role === 'TEACHER').length,
    students: users.filter((user) => user.role === 'STUDENT').length,
    subjects: subjects.length,
    docs: documents.length,
    schedules: schedules.length,
  }), [users, subjects, documents, schedules])

  return (
    <DashboardShell
      title="Admin Control Center"
      subtitle="Quản lý giáo viên, sinh viên, môn học, phân công và lịch thi từ dữ liệu backend."
      accent="from-rose-500/20 via-orange-500/10 to-transparent"
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Admin Console"
          description="Tìm kiếm dữ liệu nhanh và dùng các tác vụ quản trị thật từ backend."
          links={adminLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search users, subjects, docs..."
          stats={[
            { label: 'Users', value: String(stats.users) },
            { label: 'Teachers', value: String(stats.teachers) },
            { label: 'Students', value: String(stats.students) },
            { label: 'Subjects', value: String(stats.subjects) },
          ]}
          footer={
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/65">
              Backend support: import Excel, user/subject management, enrollments, exam schedules.
            </div>
          }
        />

        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <MetricCard label="Users" value={stats.users} tone="text-white" />
            <MetricCard label="Teachers" value={stats.teachers} tone="text-sky-200" />
            <MetricCard label="Students" value={stats.students} tone="text-emerald-200" />
            <MetricCard label="Subjects" value={stats.subjects} tone="text-amber-200" />
            <MetricCard label="Documents" value={stats.docs} tone="text-fuchsia-200" />
            <MetricCard label="Exam schedules" value={stats.schedules} tone="text-cyan-200" />
          </div>

          <Section title="Import Excel" description="Upload file .xlsx để nhập teachers, students, subjects và enrollments.">
            <form
              className="grid gap-4 rounded-2xl border border-white/10 bg-black/30 p-4 md:grid-cols-[1fr_auto]"
              onSubmit={async (event) => {
                event.preventDefault()
                if (!importFile) {
                  setImportMessage('Chọn file Excel trước.')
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
                  const imported = result.data.imported
                  setImportMessage(`Imported successfully: ${JSON.stringify(imported ?? {})}`)
                  setImportFile(null)
                }

                setImportLoading(false)
              }}
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-white/75">Excel file</label>
                <input
                  type="file"
                  accept=".xlsx"
                  onChange={(event) => setImportFile(event.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
                />
              </div>
              <button
                type="submit"
                disabled={importLoading}
                className="h-12 self-end rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {importLoading ? 'Importing...' : 'Import Excel'}
              </button>
            </form>
            {importMessage ? <p className="mt-3 text-sm text-white/70">{importMessage}</p> : null}
          </Section>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Users" description="Danh sách tài khoản từ /users/manage/">
              <Table rows={filteredUsers.slice(0, 6).map((user) => [user.full_name || user.email, user.email, user.role, user.is_active ? 'Active' : 'Inactive'])} />
            </Section>
            <Section title="Subjects" description="Môn học và số sinh viên đang học">
              <Table rows={filteredSubjects.slice(0, 6).map((subject) => [subject.subject_code, subject.subject_name, String(subject.credits), String(subject.active_students_count ?? 0)])} />
            </Section>
            <Section title="Enrollments" description="Kết quả từ /subjects/enrollments/">
              <Table rows={filteredEnrollments.slice(0, 6).map((item) => [String(item.subject), String(item.student), item.status, item.grade == null ? '-' : String(item.grade)])} />
            </Section>
            <Section title="Documents" description="Tài liệu upload gần nhất">
              <Table rows={filteredDocuments.slice(0, 6).map((doc) => [doc.title, doc.file_type, String(doc.subject), new Date(doc.created_at).toLocaleDateString()])} />
            </Section>
          </div>

          <Section title="Notes" description="Trạng thái gọi API">
            <ul className="grid gap-2 text-sm text-white/75 md:grid-cols-2">
              {notes.map((note) => (
                <li key={note} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">{note}</li>
              ))}
            </ul>
          </Section>

          <Section title="Exam schedules" description="Lịch thi từ backend /subjects/exam-schedules/">
            <Table rows={filteredSchedules.map((schedule) => [schedule.title, schedule.exam_type, schedule.exam_date, String(schedule.subject)])} />
          </Section>
        </div>
      </div>
    </DashboardShell>
  )
}

function MetricCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
      <p className="text-sm uppercase tracking-[0.3em] text-white/40">{label}</p>
      <p className={`mt-3 text-3xl font-black ${tone}`}>{value}</p>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="text-sm text-white/55">{description}</p>
      </div>
      {children}
    </section>
  )
}

function Table({ rows }: { rows: string[][] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10">
      <table className="min-w-full text-left text-sm">
        <tbody>
          {rows.length > 0 ? rows.map((row, index) => (
            <tr key={`${row.join('-')}-${index}`} className="border-t border-white/10 first:border-t-0">
              {row.map((cell, cellIndex) => (
                <td key={`${cell}-${cellIndex}`} className="px-3 py-3 text-white/80">{cell}</td>
              ))}
            </tr>
          )) : (
            <tr>
              <td className="px-3 py-4 text-white/50">No data</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
