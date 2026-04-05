import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { IconBook, IconClipboardCheck, IconCalendarEvent, IconMessageChatbot, IconBrain, IconChevronRight, IconClock, IconUsers } from '@tabler/icons-react'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../components/dashboard/Accordion'
import {
  CompactRow,
  List,
  MetricCard,
  MiniList,
  studentLinks,
} from '../components/student/StudentDashboardParts'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet } from '../lib/dashboardApi'

/* ─── Types ─────────────────────────────────────────────────────── */
interface SubjectItem {
  id: number; subject_code: string; subject_name: string; credits: number; active_students_count?: number
}
interface EnrollmentItem {
  id: number; subject: number; student: number; status: string; grade: number | null
}
interface ScheduleItem {
  id: number; subject: number; title: string; exam_type: string; exam_date: string
}
interface ChatSessionItem {
  id: number; subject: number; title: string; created_at: string
}
interface QuizItem {
  id: number; subject: number; title: string; question_count?: number; created_at: string
}

/* ─── Fallbacks ─────────────────────────────────────────────────── */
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

/* ─── Status pill ───────────────────────────────────────────────── */
function StatusPill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
      ok ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} />
      {children}
    </span>
  )
}

/* ─── Grade badge ───────────────────────────────────────────────── */
function GradeBadge({ grade }: { grade: number | null }) {
  if (grade === null) return <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-xs font-semibold text-sky-300">Đang học</span>
  const color = grade >= 8 ? 'emerald' : grade >= 6 ? 'sky' : 'amber'
  return (
    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
      color === 'emerald' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' :
      color === 'sky' ? 'border-sky-400/30 bg-sky-400/10 text-sky-300' :
      'border-amber-400/30 bg-amber-400/10 text-amber-300'
    }`}>{grade.toFixed(1)}</span>
  )
}

/* ─── Page ─────────────────────────────────────────────────────── */
export function StudentDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [notes, setNotes] = useState<Record<string, boolean>>({})
  const [search, setSearch] = useState('')

  const currentRole = getAuthRole()
  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'STUDENT') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  useEffect(() => {
    Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
      apiGet<ChatSessionItem[]>('/chat/sessions/'),
      apiGet<QuizItem[]>('/chat/quizzes/'),
    ]).then(([sr, er, scr, sessr, qr]) => {
      setSubjects(sr.data ?? fallbackSubjects)
      setEnrollments(er.data ?? fallbackEnrollments)
      setSchedules(scr.data ?? fallbackSchedules)
      setSessions(sessr.data ?? fallbackSessions)
      setQuizzes(qr.data ?? fallbackQuizzes)
      setNotes({
        subjects:    !sr.error,
        enrollments: !er.error,
        schedules:   !scr.error,
        sessions:    !sessr.error,
        quizzes:     !qr.error,
      })
    })
  }, [])

  const q = search.trim().toLowerCase()
  const filteredSubjects    = subjects.filter(s    => `${s.subject_code} ${s.subject_name}`.toLowerCase().includes(q))
  const filteredEnrollments = enrollments.filter(e => `${e.status} ${e.grade ?? ''}`.toLowerCase().includes(q))
  const filteredSchedules   = schedules.filter(s   => `${s.title} ${s.exam_type}`.toLowerCase().includes(q))
  const filteredSessions    = sessions.filter(ss    => `${ss.title} ${new Date(ss.created_at).toLocaleDateString()}`.toLowerCase().includes(q))
  const filteredQuizzes    = quizzes.filter(qq    => `${qq.title} ${qq.question_count ?? 0}`.toLowerCase().includes(q))

  const summary = useMemo(() => ({
    subjects:    subjects.length,
    enrollments: enrollments.length,
    schedules:   schedules.length,
    sessions:    sessions.length,
    quizzes:     quizzes.length,
  }), [subjects, enrollments, schedules, sessions, quizzes])

  /* ─── Grade summary ────────────────────────────────────────────── */
  const gradeAvg = useMemo(() => {
    const graded = enrollments.filter(e => e.grade !== null)
    if (!graded.length) return null
    return (graded.reduce((s, e) => s + (e.grade ?? 0), 0) / graded.length).toFixed(1)
  }, [enrollments])

  return (
    <DashboardShell
      title="Student Dashboard"
      subtitle="Theo dõi môn học, lịch thi, lịch sử chat và quiz của bạn trong một giao diện tập trung."
    >
      <div className="grid gap-6 lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr]">

        {/* ── Sidebar ─────────────────────────────────────────────── */}
        <DashboardSidebar
          title="Student Hub"
          description="Tìm kiếm và xem nhanh dữ liệu học tập."
          links={studentLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects, sessions..."
          stats={[
            { label: 'Subjects',    value: String(summary.subjects) },
            { label: 'Enrollments', value: String(summary.enrollments) },
            { label: 'Sessions',    value: String(summary.sessions) },
            { label: 'Quizzes',    value: String(summary.quizzes) },
          ]}
        />

        {/* ── Main content ─────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <MetricCard label="Subjects"     value={summary.subjects}    accent="emerald" icon={IconBook} />
            <MetricCard label="Enrollments"  value={summary.enrollments} accent="emerald" icon={IconClipboardCheck} />
            <MetricCard label="Schedules"    value={summary.schedules}   accent="violet"  icon={IconCalendarEvent} />
            <MetricCard label="Sessions"     value={summary.sessions}    accent="sky"     icon={IconMessageChatbot} />
            <MetricCard label="Quizzes"     value={summary.quizzes}     accent="amber"  icon={IconBrain} />
          </div>

          {/* Grade + quick stats card */}
          <div className="glass-card flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10">
                <span className="text-2xl font-black text-emerald-300">{gradeAvg ?? '—'}</span>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-white/40">Điểm trung bình</p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {gradeAvg ? `${gradeAvg} / 10` : 'Chưa có điểm'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5">
                <IconBook className="h-4 w-4 text-emerald-400/60" />
                <span className="text-sm text-white/60">{summary.subjects} môn</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5">
                <IconCalendarEvent className="h-4 w-4 text-violet-400/60" />
                <span className="text-sm text-white/60">{summary.schedules} lịch thi</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5">
                <IconBrain className="h-4 w-4 text-amber-400/60" />
                <span className="text-sm text-white/60">{summary.quizzes} quiz</span>
              </div>
            </div>
          </div>

          {/* Data accordion */}
          <Accordion type="multiple" defaultValue={['subjects', 'enrollments']}>

            {/* My Subjects */}
            <AccordionItem value="subjects" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10"><IconBook className="h-4 w-4 text-emerald-300" /></span>
                  <span className="text-[15px] font-semibold text-white">My Subjects</span>
                  <span className="ml-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-xs font-semibold text-emerald-300">{filteredSubjects.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="grid gap-2 sm:grid-cols-2">
                  {filteredSubjects.map(s => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{s.subject_code} — {s.subject_name}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                          <span>{s.credits} credits</span>
                          <span>·</span>
                          <span className="flex items-center gap-1"><IconUsers className="h-3 w-3" />{s.active_students_count ?? 0} SV</span>
                        </p>
                      </div>
                      <IconChevronRight className="ml-2 h-4 w-4 shrink-0 text-white/20" />
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Enrollments */}
            <AccordionItem value="enrollments" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10"><IconClipboardCheck className="h-4 w-4 text-emerald-300" /></span>
                  <span className="text-[15px] font-semibold text-white">My Enrollments</span>
                  <span className="ml-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-xs font-semibold text-emerald-300">{filteredEnrollments.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredEnrollments.map(e => (
                    <div key={e.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">Subject #{e.subject}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                          <span className={`rounded-full border px-2 py-0.5 ${
                            e.status === 'ACTIVE' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' :
                            'border-white/10 bg-white/[0.04] text-white/40'
                          }`}>{e.status}</span>
                        </p>
                      </div>
                      <GradeBadge grade={e.grade} />
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Schedules */}
            <AccordionItem value="schedules" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10"><IconCalendarEvent className="h-4 w-4 text-violet-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Exam Schedules</span>
                  <span className="ml-1.5 rounded-full border border-violet-400/30 bg-violet-400/10 px-2 py-0.5 text-xs font-semibold text-violet-300">{filteredSchedules.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredSchedules.map(s => {
                    const daysLeft = Math.ceil((new Date(s.exam_date).getTime() - Date.now()) / 86400000)
                    return (
                      <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{s.title}</p>
                          <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                            <IconClock className="h-3 w-3" />
                            {s.exam_date}
                            {daysLeft > 0 && <span className="ml-1 text-emerald-400/70">· Còn {daysLeft} ngày</span>}
                          </p>
                        </div>
                        <div className="ml-3 flex flex-col items-end gap-1">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            s.exam_type === 'FINAL' ? 'border-violet-400/30 bg-violet-400/10 text-violet-300' :
                            'border-sky-400/30 bg-sky-400/10 text-sky-300'
                          }`}>{s.exam_type}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Chat Sessions */}
            <AccordionItem value="sessions" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10"><IconMessageChatbot className="h-4 w-4 text-sky-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Chat Sessions</span>
                  <span className="ml-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-xs font-semibold text-sky-300">{filteredSessions.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredSessions.map(ss => (
                    <div key={ss.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{ss.title}</p>
                        <p className="mt-0.5 text-xs text-white/40">{new Date(ss.created_at).toLocaleString('vi-VN')}</p>
                      </div>
                      <IconChevronRight className="ml-2 h-4 w-4 shrink-0 text-white/20" />
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Quizzes */}
            <AccordionItem value="quizzes" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10"><IconBrain className="h-4 w-4 text-amber-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Available Quizzes</span>
                  <span className="ml-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-xs font-semibold text-amber-300">{filteredQuizzes.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredQuizzes.map(qq => (
                    <div key={qq.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{qq.title}</p>
                        <p className="mt-0.5 text-xs text-white/40">{qq.question_count ?? 0} câu · {new Date(qq.created_at).toLocaleDateString('vi-VN')}</p>
                      </div>
                      <span className="ml-3 shrink-0 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">Làm quiz</span>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

          </Accordion>

          {/* Sync status */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-white/40">API Sync Status</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {Object.entries(notes).map(([key, ok]) => (
                <div key={key} className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 capitalize">
                  <StatusPill ok={ok}>{key}</StatusPill>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </DashboardShell>
  )
}
