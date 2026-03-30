import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet } from '../lib/dashboardApi'

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  credits: number
  active_students_count?: number
}

interface EnrollmentItem {
  id: number
  subject: number
  student: number
  status: string
  grade: number | null
}

interface ScheduleItem {
  id: number
  subject: number
  title: string
  exam_type: string
  exam_date: string
}

interface ChatSessionItem {
  id: number
  subject: number
  title: string
  created_at: string
}

interface QuizItem {
  id: number
  subject: number
  title: string
  question_count?: number
  created_at: string
}

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', credits: 3, active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', credits: 4, active_students_count: 12 },
]

const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, student: 3, status: 'ACTIVE', grade: null },
  { id: 2, subject: 2, student: 3, status: 'ACTIVE', grade: 8.7 },
]

const fallbackSchedules: ScheduleItem[] = [
  { id: 1, subject: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18' },
  { id: 2, subject: 2, title: 'Final AI201', exam_type: 'FINAL', exam_date: '2026-05-10' },
]

const fallbackSessions: ChatSessionItem[] = [
  { id: 1, subject: 1, title: 'Question about chapter 1', created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'RAG revision', created_at: new Date().toISOString() },
]

const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Chapter 1 Review', question_count: 5, created_at: new Date().toISOString() },
]

export function StudentDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [notes, setNotes] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const currentRole = getAuthRole()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== 'STUDENT') {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  useEffect(() => {
    async function load() {
      const results = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
        apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
        apiGet<ChatSessionItem[]>('/chat/sessions/'),
        apiGet<QuizItem[]>('/chat/quizzes/'),
      ])

      const [subjectsResult, enrollmentsResult, schedulesResult, sessionsResult, quizzesResult] = results
      setSubjects(subjectsResult.data ?? fallbackSubjects)
      setEnrollments(enrollmentsResult.data ?? fallbackEnrollments)
      setSchedules(schedulesResult.data ?? fallbackSchedules)
      setSessions(sessionsResult.data ?? fallbackSessions)
      setQuizzes(quizzesResult.data ?? fallbackQuizzes)

      setNotes([
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects loaded from backend',
        enrollmentsResult.error ? `Enrollments: ${enrollmentsResult.error}` : 'Enrollments loaded from backend',
        schedulesResult.error ? `Schedules: ${schedulesResult.error}` : 'Schedules loaded from backend',
        sessionsResult.error ? `Sessions: ${sessionsResult.error}` : 'Sessions loaded from backend',
        quizzesResult.error ? `Quizzes: ${quizzesResult.error}` : 'Quizzes loaded from backend',
      ])
    }

    load()
  }, [])

  const summary = useMemo(() => ({
    subjects: subjects.length,
    enrollments: enrollments.length,
    schedules: schedules.length,
    sessions: sessions.length,
    quizzes: quizzes.length,
  }), [subjects, enrollments, schedules, sessions, quizzes])

  const normalizedSearch = search.trim().toLowerCase()

  const filteredSubjects = useMemo(
    () => subjects.filter((subject) => [subject.subject_code, subject.subject_name].join(' ').toLowerCase().includes(normalizedSearch)),
    [subjects, normalizedSearch]
  )

  const filteredEnrollments = useMemo(
    () => enrollments.filter((enrollment) => [String(enrollment.subject), enrollment.status, String(enrollment.grade ?? '')].join(' ').toLowerCase().includes(normalizedSearch)),
    [enrollments, normalizedSearch]
  )

  const filteredSchedules = useMemo(
    () => schedules.filter((schedule) => [schedule.title, schedule.exam_type, schedule.exam_date].join(' ').toLowerCase().includes(normalizedSearch)),
    [schedules, normalizedSearch]
  )

  const filteredSessions = useMemo(
    () => sessions.filter((session) => [session.title, new Date(session.created_at).toLocaleDateString()].join(' ').toLowerCase().includes(normalizedSearch)),
    [sessions, normalizedSearch]
  )

  const filteredQuizzes = useMemo(
    () => quizzes.filter((quiz) => [quiz.title, String(quiz.question_count ?? 0)].join(' ').toLowerCase().includes(normalizedSearch)),
    [quizzes, normalizedSearch]
  )

  return (
    <DashboardShell
      title="Student Dashboard"
      subtitle="Xem môn học, lịch thi, lịch sử chat và quiz đang có."
      accent="from-emerald-500/20 via-teal-500/10 to-transparent"
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Student Hub"
          description="Tìm nhanh môn học, lịch thi, chat sessions và quiz của bạn."
          links={studentLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects, sessions, quizzes..."
          stats={[
            { label: 'Subjects', value: String(summary.subjects) },
            { label: 'Enrollments', value: String(summary.enrollments) },
            { label: 'Sessions', value: String(summary.sessions) },
            { label: 'Quizzes', value: String(summary.quizzes) },
          ]}
          footer={
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/65">
              Nếu backend chưa trả đủ dữ liệu, dashboard sẽ fallback mock và ghi chú ở phần Sync status.
            </div>
          }
        />

        <div className="grid min-h-0 gap-6 xl:grid-cols-[1.18fr_0.82fr]">
          <div className="min-h-0 space-y-6 overflow-y-auto pr-1">
            <div className="rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.2)]">
              <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Dash feed</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-white">Student Dashboard</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">
                Theo dõi môn học, lịch thi, lịch sử chat và quiz đang có trong một giao diện tối, gọn và nhất quán.
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-5">
                <MetricCard label="Subjects" value={summary.subjects} />
                <MetricCard label="Enrollments" value={summary.enrollments} />
                <MetricCard label="Schedules" value={summary.schedules} />
                <MetricCard label="Sessions" value={summary.sessions} />
                <MetricCard label="Quizzes" value={summary.quizzes} />
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Section title="My subjects" description="Kết quả từ /subjects/manage/ và enrollments">
                <List items={filteredSubjects.map((subject) => `${subject.subject_code} - ${subject.subject_name}`)} />
              </Section>
              <Section title="My enrollments" description="Enrollments của sinh viên từ backend">
                <List items={filteredEnrollments.map((enrollment) => `Subject ${enrollment.subject} - ${enrollment.status} - ${enrollment.grade ?? '-'}`)} />
              </Section>
              <Section title="Exam schedules" description="Lịch thi được lọc từ backend">
                <List items={filteredSchedules.map((schedule) => `${schedule.title} - ${schedule.exam_date}`)} />
              </Section>
              <Section title="Quiz activity" description="Quiz có sẵn cho sinh viên">
                <List items={filteredQuizzes.map((quiz) => `${quiz.title} - ${quiz.question_count ?? 0} câu`)} />
              </Section>
            </div>

            <Section title="Recent chat sessions" description="Lịch sử hội thoại từ /chat/sessions/">
              <List items={filteredSessions.map((session) => `${session.title} - ${new Date(session.created_at).toLocaleDateString()}`)} />
            </Section>

            <Section title="Sync status" description="Trạng thái gọi API">
              <ul className="grid gap-2 text-sm text-white/75 md:grid-cols-2">
                {notes.map((note) => (
                  <li key={note} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">{note}</li>
                ))}
              </ul>
            </Section>
          </div>

          <div className="space-y-6">
            <Section title="Quiz statistics" description="Tổng quan học tập hiện tại.">
              <div className="flex items-center justify-between rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 px-4 py-5">
                <div>
                  <p className="text-sm text-white/55">Active quizzes</p>
                  <p className="mt-2 text-4xl font-black text-white">{summary.quizzes}</p>
                </div>
                <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm font-medium text-emerald-100">
                  View all
                </div>
              </div>
            </Section>

            <Section title="Student activity" description="Các hoạt động gần đây của bạn.">
              <div className="space-y-3">
                <CompactRow title="Chat sessions" value={String(summary.sessions)} meta="Đã mở trong tuần này" />
                <CompactRow title="Enrollments" value={String(summary.enrollments)} meta="Đang theo học" />
                <CompactRow title="Schedules" value={String(summary.schedules)} meta="Lịch thi sắp tới" />
                <CompactRow title="Quizzes" value={String(summary.quizzes)} meta="Quiz khả dụng" />
              </div>
            </Section>

            <Section title="Live preview" description="Danh sách rút gọn để xem nhanh.">
              <div className="space-y-4">
                <MiniList title="Subjects" items={filteredSubjects.map((subject) => `${subject.subject_code} - ${subject.subject_name}`)} />
                <MiniList title="Schedules" items={filteredSchedules.map((schedule) => `${schedule.title} - ${schedule.exam_date}`)} />
              </div>
            </Section>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}

const studentLinks = [
  { label: 'Overview', to: '/student', description: 'Tổng quan cá nhân' },
  { label: 'Subjects', to: '/student#subjects', description: 'Môn học đang học' },
  { label: 'Enrollments', to: '/student#enrollments', description: 'Trạng thái đăng ký' },
  { label: 'Schedules', to: '/student#schedules', description: 'Lịch thi' },
  { label: 'Sessions', to: '/student#sessions', description: 'Lịch sử chat' },
  { label: 'Quizzes', to: '/student#quizzes', description: 'Quiz available' },
]

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#09111f]/80 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
      <p className="text-xs uppercase tracking-[0.3em] text-white/40">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-4 shadow-[0_14px_50px_rgba(0,0,0,0.14)]">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="text-sm text-white/55">{description}</p>
      </div>
      {children}
    </section>
  )
}

function List({ items }: { items: string[] }) {
  return (
    <div className="space-y-2 text-sm text-white/80">
      {items.length > 0 ? items.map((item) => (
        <div key={item} className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2">{item}</div>
      )) : <div className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2 text-white/50">No data</div>}
    </div>
  )
}

function CompactRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-[#09111f]/80 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/50">{meta}</p>
      </div>
      <span className="text-sm font-semibold text-emerald-200">{value}</span>
    </div>
  )
}

function MiniList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-white">{title}</p>
      <div className="space-y-2 text-sm text-white/80">
        {items.length > 0 ? items.slice(0, 4).map((item) => (
          <div key={item} className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2">{item}</div>
        )) : <div className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2 text-white/50">No data</div>}
      </div>
    </div>
  )
}
