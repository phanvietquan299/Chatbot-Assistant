import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { StudentDashboardLayout } from '../components/dashboard/StudentDashboardLayout'
import { studentLinks } from '../components/student/StudentDashboardParts'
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

interface DocumentItem {
  id: number
  subject: number
  title: string
  file_type: string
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

const fallbackDocuments: DocumentItem[] = [
  { id: 1, subject: 1, title: 'Chapter 1 Slides', file_type: 'LECTURE', created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'RAG Notes', file_type: 'REFERENCE', created_at: new Date().toISOString() },
]

export function StudentDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [sessions, setSessions] = useState<ChatSessionItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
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
        apiGet<DocumentItem[]>('/documents/uploads/'),
      ])

      const [subjectsResult, enrollmentsResult, schedulesResult, sessionsResult, quizzesResult, documentsResult] = results
      const nextSubjects = subjectsResult.data && subjectsResult.data.length > 0 ? subjectsResult.data : fallbackSubjects

      setSubjects(nextSubjects)
      setEnrollments(enrollmentsResult.data ?? fallbackEnrollments)
      setSchedules(schedulesResult.data ?? fallbackSchedules)
      setSessions(sessionsResult.data ?? fallbackSessions)
      setQuizzes(quizzesResult.data ?? fallbackQuizzes)
      setDocuments(documentsResult.data ?? fallbackDocuments)
      setSelectedSubjectId((current) => current ?? nextSubjects[0]?.id ?? null)

      setNotes([
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects loaded from backend',
        enrollmentsResult.error ? `Enrollments: ${enrollmentsResult.error}` : 'Enrollments loaded from backend',
        schedulesResult.error ? `Schedules: ${schedulesResult.error}` : 'Schedules loaded from backend',
        sessionsResult.error ? `Sessions: ${sessionsResult.error}` : 'Sessions loaded from backend',
        quizzesResult.error ? `Quizzes: ${quizzesResult.error}` : 'Quizzes loaded from backend',
        documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents loaded from backend',
      ])
    }

    load()
  }, [])

  const summary = useMemo(
    () => ({
      subjects: subjects.length,
      enrollments: enrollments.length,
      schedules: schedules.length,
      sessions: sessions.length,
      quizzes: quizzes.length,
    }),
    [subjects, enrollments, schedules, sessions, quizzes]
  )

  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId) ?? null

  const selectedSubjectDocuments = useMemo(
    () => documents.filter((document) => document.subject === selectedSubjectId),
    [documents, selectedSubjectId]
  )

  const selectedSubjectQuizzes = useMemo(
    () => quizzes.filter((quiz) => quiz.subject === selectedSubjectId),
    [quizzes, selectedSubjectId]
  )

  const selectedSubjectSessions = useMemo(
    () => sessions.filter((session) => session.subject === selectedSubjectId),
    [sessions, selectedSubjectId]
  )

  const selectedSubjectSchedules = useMemo(
    () => schedules.filter((schedule) => schedule.subject === selectedSubjectId),
    [schedules, selectedSubjectId]
  )

  return (
    <DashboardShell
      title="Student Dashboard"
      subtitle="Giao diện tối giản cho học, chat, và làm quiz theo từng môn học."
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Student Hub"
          description="Tìm nhanh môn học, tài liệu, chat sessions và quiz của bạn."
          links={studentLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects, sessions, quizzes, docs..."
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

        <StudentDashboardLayout
          subjectSelector={
            <label className="block">
              <span className="mb-2 block text-[11px] uppercase tracking-[0.28em] text-white/45">Subject</span>
              <select
                value={selectedSubjectId ?? ''}
                onChange={(event) => setSelectedSubjectId(Number(event.target.value))}
                className="h-12 w-full rounded-2xl border border-white/10 bg-[#111827] px-4 text-sm text-white outline-none focus:border-white/25"
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.subject_code} - {subject.subject_name}
                  </option>
                ))}
              </select>
            </label>
          }
          statusPanel={
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-white/60">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{selectedSubject ? selectedSubject.subject_code : 'No subject selected'}</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{summary.sessions} chats</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{summary.quizzes} quizzes</span>
              {selectedSubject ? (
                <Link to={`/subjects/${selectedSubject.id}`} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 hover:bg-white/10">
                  Open subject details
                </Link>
              ) : null}
            </div>
          }
          leftPanel={
            <div className="space-y-6">
              <div className="rounded-[1.5rem] border border-white/10 bg-[#09111f]/80 p-5 shadow-[0_14px_50px_rgba(0,0,0,0.18)]">
                <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Chat focus</p>
                <h3 className="mt-2 text-2xl font-semibold text-white">Chat with your subject context</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">
                  Mở chat để hỏi về nội dung môn học, tóm tắt chương, hoặc tạo câu hỏi ôn tập.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {['Tóm tắt chương 1', 'Giải thích khái niệm...', 'Tạo 5 câu quiz', 'Trích dẫn nguồn'].map((prompt) => (
                    <button key={prompt} type="button" className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10">
                      {prompt}
                    </button>
                  ))}
                </div>

                <button type="button" className="mt-5 inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#202123] transition hover:bg-white/90">
                  Open chat
                </button>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-[#09111f]/80 p-5 shadow-[0_14px_50px_rgba(0,0,0,0.18)]">
                <h3 className="text-lg font-semibold text-white">Recent chat history</h3>
                <div className="mt-4 space-y-3">
                  {selectedSubjectSessions.map((session) => (
                    <div key={session.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-sm font-medium text-white">{session.title}</p>
                      <p className="mt-1 text-xs text-white/50">{new Date(session.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                  {selectedSubjectSessions.length === 0 ? <p className="text-sm text-white/50">No sessions for this subject yet.</p> : null}
                </div>
              </div>
            </div>
          }
          knowledgePanel={
            <div className="rounded-[1.5rem] border border-white/10 bg-[#09111f]/80 p-5 shadow-[0_14px_50px_rgba(0,0,0,0.18)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Knowledge</p>
                  <h3 className="mt-2 text-lg font-semibold text-white">Read-only documents</h3>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">{selectedSubjectDocuments.length}</span>
              </div>

              <div className="mt-4 space-y-3">
                {selectedSubjectDocuments.map((document) => (
                  <div key={document.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-sm font-medium text-white">{document.title}</p>
                    <p className="mt-1 text-xs text-white/50">{document.file_type} · {new Date(document.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
                {selectedSubjectDocuments.length === 0 ? <p className="text-sm text-white/50">No documents yet for this subject.</p> : null}
              </div>
            </div>
          }
          quizPanel={
            <div className="rounded-[1.5rem] border border-white/10 bg-[#09111f]/80 p-5 shadow-[0_14px_50px_rgba(0,0,0,0.18)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Quiz</p>
                  <h3 className="mt-2 text-lg font-semibold text-white">Quick practice</h3>
                </div>
                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-100">{selectedSubjectQuizzes.length}</span>
              </div>

              <div className="mt-4 space-y-3">
                {selectedSubjectQuizzes.map((quiz) => (
                  <div key={quiz.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-sm font-medium text-white">{quiz.title}</p>
                    <p className="mt-1 text-xs text-white/50">{quiz.question_count ?? 0} questions</p>
                  </div>
                ))}
                {selectedSubjectQuizzes.length === 0 ? <p className="text-sm text-white/50">No quizzes available for this subject.</p> : null}
              </div>
            </div>
          }
          activityPanel={
            <div className="rounded-[1.5rem] border border-white/10 bg-[#09111f]/80 p-5 shadow-[0_14px_50px_rgba(0,0,0,0.18)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Recent activity</p>
                  <h3 className="mt-2 text-lg font-semibold text-white">What changed lately</h3>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">Live</span>
              </div>

              <div className="mt-4 space-y-3">
                {selectedSubjectSchedules.map((schedule) => (
                  <div key={schedule.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                    <p className="text-sm font-medium text-white">{schedule.title}</p>
                    <p className="mt-1 text-xs text-white/50">Exam {schedule.exam_date}</p>
                  </div>
                ))}
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-sm font-medium text-white">Enrollments</p>
                  <p className="mt-1 text-xs text-white/50">{enrollments.length} active enrollments</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-sm font-medium text-white">Sync status</p>
                  <p className="mt-1 text-xs text-white/50">{notes[0] ?? 'Backend synced'}</p>
                </div>
              </div>
            </div>
          }
        />
      </div>
    </DashboardShell>
  )
}
