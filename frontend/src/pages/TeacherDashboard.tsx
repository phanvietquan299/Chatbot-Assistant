import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom'
import {
  BookIcon, Brain, ChevronDown, CircleUserRound,
  FileIcon, LogOut, Plus, Search, Upload, X,
  UsersIcon, BarChart3, CheckCircle2, TrendingUp,
} from 'lucide-react'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { SearchField, SectionCard, StatCard } from '../components/admin/AdminDashboardParts'
import { API_BASE_URL } from '../lib/auth'
import {
  apiDelete, apiGet, apiPost, apiUploadWithProgress, unwrapList,
} from '../lib/dashboardApi'
import {
  clearAuthSession, getAuthDisplayName, getAuthEmail,
  getAuthRole, hasAuthToken, resolvePostAuthRoute,
} from '../lib/auth'

// ─── Types ─────────────────────────────────────────────────────────────────────

/* ─── Types ─────────────────────────────────────────────────────── */
interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  description: string
  credits: number
  teachers?: number[]
  students_count?: number
}
interface DocumentItem {
  id: number
  subject: number
  title: string
  description?: string | null
  file?: string | null
  file_path?: string
  file_type: string
  created_at: string
  updated_at: string
}
interface QuizItem {
  id: number
  subject: number
  subject_name?: string
  title: string
  description?: string | null
  chapter?: string | null
  question_count?: number
  is_generated?: boolean
  created_at: string
}

interface UserProfile {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
}

interface StudentInfo {
  id: number
  email: string
  full_name: string
  enrolled_at?: string
}

interface StudentResultItem {
  id: number
  student: number
  student_name: string
  student_email: string
  quiz: number
  quiz_title: string
  score: number | null
  max_score: number | null
  completed_at?: string | null
  time_spent_seconds?: number | null
  answers?: Array<{ question: string; correct: boolean; selected_option?: string }>
}

// ─── Nav items ─────────────────────────────────────────────────────────────────

const teacherNavItems = [
  { label: 'Overview', to: '/dashboard', description: 'Main dashboard', icon: BookIcon },
  { label: 'Students', to: '/dashboard/students', description: 'View enrolled students', icon: UsersIcon },
  { label: 'Quiz Results', to: '/dashboard/quiz-results', description: 'Track student quiz results', icon: BarChart3 },
  { label: 'Documents', to: '/dashboard/documents', description: 'Upload & manage documents', icon: FileIcon },
  { label: 'Quizzes', to: '/dashboard/quizzes', description: 'Create & view quizzes', icon: Brain },
  { label: 'Chat', to: '/chat', description: 'AI chat with students', icon: Brain },
]

// ─── Loading skeleton ────────────────────────────────────────────────────────────

function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-white/5 ${className}`} />
}

function LoadingOverlay() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1.4fr]">
        <SkeletonBlock className="h-44" />
        <SkeletonBlock className="h-44" />
        <SkeletonBlock className="h-44" />
      </div>
      <SkeletonBlock className="h-64" />
    </div>
  )
}

// ─── TeacherStudentsPage ───────────────────────────────────────────────────────

function TeacherStudentsPage({
  manageableSubjects,
}: {
  manageableSubjects: SubjectItem[]
}) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [students, setStudents] = useState<StudentInfo[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    if (manageableSubjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(String(manageableSubjects[0].id))
    }
  }, [manageableSubjects, selectedSubjectId])

  useEffect(() => {
    if (selectedSubjectId) {
      void loadStudents()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubjectId])

  async function loadStudents() {
    setLoading(true)
    const result = await apiGet<StudentInfo[]>(`/subjects/${selectedSubjectId}/students/`)
    const data = unwrapList(result.data)
    setStudents(data)
    if (result.error) { setMessage(result.error) }
    setLoading(false)
  }

  const selectedSubject = useMemo(
    () => manageableSubjects.find((s) => String(s.id) === selectedSubjectId) ?? null,
    [selectedSubjectId, manageableSubjects],
  )

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return students.filter((s) =>
      !q || [s.full_name, s.email].join(' ').toLowerCase().includes(q),
    )
  }, [students, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => { setCurrentPage(1) }, [searchQuery])
  useEffect(() => { setCurrentPage((p) => Math.min(p, totalPages)) }, [totalPages])

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-white">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-white sm:text-[2.45rem]">My Students</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            View and manage students enrolled in your subjects.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="My Subjects" value={manageableSubjects.length} hint="Subjects you teach" tone="blue" icon={BookIcon} />
        <StatCard label="Students" value={students.length} hint={`In ${selectedSubject?.subject_code ?? 'selected subject'}`} tone="emerald" icon={UsersIcon} />
        <StatCard label="Filtered" value={filtered.length} hint="After search filter" tone="amber" icon={Search} />
      </div>

      {message && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{message}</div>
      )}

      <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
        <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-white/70 lg:max-w-sm">
            Select Subject
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
            >
              <option value="" className="bg-slate-900">— Select subject —</option>
              {manageableSubjects.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">{s.subject_code} – {s.subject_name}</option>
              ))}
            </select>
          </label>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search by name or email..." />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-[0.18em] text-white/40">
              <tr>
                <th className="px-5 py-4 font-medium text-white/50">#</th>
                <th className="px-5 py-4 font-medium text-white/50">Name</th>
                <th className="px-5 py-4 font-medium text-white/50">Email</th>
                <th className="px-5 py-4 font-medium text-white/50">Enrolled</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSubjectId ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={4}>Select a subject to view students.</td></tr>
              ) : loading ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={4}>Loading...</td></tr>
              ) : paginated.length > 0 ? paginated.map((s, i) => (
                <tr key={s.id} className="border-t border-white/10 transition hover:bg-white/5">
                  <td className="px-5 py-4 text-white/50">#{(currentPage - 1) * pageSize + i + 1}</td>
                  <td className="px-5 py-4 font-semibold text-white">{s.full_name || '—'}</td>
                  <td className="px-5 py-4 text-white/60">{s.email}</td>
                  <td className="px-5 py-4 text-white/50 text-xs">{s.enrolled_at ? new Date(s.enrolled_at).toLocaleDateString('en-US') : '—'}</td>
                </tr>
              )) : (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={4}>No students enrolled in this subject.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
            <p className="text-xs text-white/40">
              Showing {Math.min((currentPage - 1) * pageSize + 1, filtered.length)}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-30"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </SectionCard>
    </section>
  )
}

// ─── TeacherQuizResultsPage ────────────────────────────────────────────────────

function TeacherQuizResultsPage({
  manageableSubjects,
}: {
  manageableSubjects: SubjectItem[]
}) {
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedQuizId, setSelectedQuizId] = useState('')
  const [results, setResults] = useState<StudentResultItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  useEffect(() => {
    if (manageableSubjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(String(manageableSubjects[0].id))
    }
  }, [manageableSubjects, selectedSubjectId])

  useEffect(() => {
    if (selectedSubjectId) {
      void loadQuizzes()
      setSelectedQuizId('')
      setResults([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubjectId])

  useEffect(() => {
    if (selectedQuizId) {
      void loadResults()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedQuizId])

  async function loadQuizzes() {
    const r = await apiGet<QuizItem[]>(`/chat/quizzes/?subject_id=${selectedSubjectId}`)
    const qs = unwrapList(r.data)
    setQuizzes(qs)
  }

  async function loadResults() {
    setLoading(true)
    const result = await apiGet<StudentResultItem[]>(
      `/chat/quizzes/${selectedQuizId}/results/`,
    )
    const data = unwrapList(result.data)
    setResults(data)
    if (result.error) { setMessage(result.error) }
    setLoading(false)
  }

  // selectedSubject available for breadcrumb or future filters

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return results.filter((r) =>
      !q || [r.student_name, r.student_email, r.quiz_title].join(' ').toLowerCase().includes(q),
    )
  }, [results, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => { setCurrentPage(1) }, [searchQuery])
  useEffect(() => { setCurrentPage((p) => Math.min(p, totalPages)) }, [totalPages])

  const avgScore = useMemo(() => {
    const scored = results.filter((r) => r.score !== null && r.max_score !== null && r.max_score > 0)
    if (scored.length === 0) return null
    const avg = scored.reduce((acc, r) => acc + (r.score! / r.max_score!), 0) / scored.length
    return (avg * 100).toFixed(1)
  }, [results])

  const completedCount = results.filter((r) => r.completed_at).length

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-white">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-white sm:text-[2.45rem]">Quiz Results</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            Track how your students perform on quizzes you created.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="My Subjects" value={manageableSubjects.length} hint="Subjects you teach" tone="blue" icon={BookIcon} />
        <StatCard label="Quizzes" value={quizzes.length} hint={`In selected subject`} tone="blue" icon={Brain} />
        <StatCard label="Completed" value={completedCount} hint={`${results.length > 0 ? `${completedCount}/${results.length}` : '—'} attempts`} tone="emerald" icon={CheckCircle2} />
        <StatCard label="Avg Score" value={avgScore ? `${avgScore}%` : '—'} hint="Across all attempts" tone="amber" icon={TrendingUp} />
      </div>

      {message && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{message}</div>
      )}

      <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
        <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 lg:flex-row">
            <label className="flex min-w-0 flex-col gap-2 text-sm font-medium text-white/70 lg:min-w-[200px]">
              Subject
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none transition focus:border-sky-500/50"
              >
                <option value="" className="bg-slate-900">— Select subject —</option>
                {manageableSubjects.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900">{s.subject_code} – {s.subject_name}</option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-2 text-sm font-medium text-white/70 lg:min-w-[200px]">
              Quiz
              <select
                value={selectedQuizId}
                onChange={(e) => setSelectedQuizId(e.target.value)}
                disabled={!selectedSubjectId}
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white outline-none transition focus:border-sky-500/50 disabled:opacity-40"
              >
                <option value="" className="bg-slate-900">— Select quiz —</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id} className="bg-slate-900">{q.title} ({q.chapter ?? '—'})</option>
                ))}
              </select>
            </label>
          </div>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search student..." />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-[0.18em] text-white/40">
              <tr>
                <th className="px-5 py-4 font-medium text-white/50">#</th>
                <th className="px-5 py-4 font-medium text-white/50">Student</th>
                <th className="px-5 py-4 font-medium text-white/50">Quiz</th>
                <th className="px-5 py-4 font-medium text-white/50">Score</th>
                <th className="px-5 py-4 font-medium text-white/50">Time Spent</th>
                <th className="px-5 py-4 font-medium text-white/50">Completed At</th>
              </tr>
            </thead>
            <tbody>
              {!selectedQuizId ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={6}>Select a quiz to view results.</td></tr>
              ) : loading ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={6}>Loading...</td></tr>
              ) : paginated.length > 0 ? paginated.map((r, i) => (
                <tr key={r.id} className="border-t border-white/10 transition hover:bg-white/5">
                  <td className="px-5 py-4 text-white/50">#{(currentPage - 1) * pageSize + i + 1}</td>
                  <td className="px-5 py-4">
                    <div>
                      <p className="font-semibold text-white">{r.student_name || '—'}</p>
                      <p className="text-xs text-white/50">{r.student_email}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-white/70">{r.quiz_title}</td>
                  <td className="px-5 py-4">
                    {r.score !== null && r.max_score !== null ? (
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                        r.score / r.max_score >= 0.8 ? 'bg-emerald-500/20 text-emerald-400' :
                        r.score / r.max_score >= 0.5 ? 'bg-amber-500/20 text-amber-400' :
                        'bg-rose-500/20 text-rose-400'
                      }`}>
                        {r.score}/{r.max_score}
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/40">Not completed</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-white/60 text-xs">
                    {r.time_spent_seconds != null
                      ? `${Math.floor(r.time_spent_seconds / 60)}m ${r.time_spent_seconds % 60}s`
                      : '—'}
                  </td>
                  <td className="px-5 py-4 text-white/50 text-xs">
                    {r.completed_at ? new Date(r.completed_at).toLocaleString('en-US') : '—'}
                  </td>
                </tr>
              )) : (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={6}>No results for this quiz yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
            <p className="text-xs text-white/40">
              Showing {Math.min((currentPage - 1) * pageSize + 1, filtered.length)}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-30"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 transition hover:bg-white/10 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </SectionCard>
    </section>
  )
}

// ─── TeacherOverviewPage ────────────────────────────────────────────────────────

function TeacherOverviewPage({
  manageableSubjects,
  documents,
  quizzes,
  loading,
}: {
  manageableSubjects: SubjectItem[]
  documents: DocumentItem[]
  quizzes: QuizItem[]
  loading: boolean
}) {
  const [studentCounts, setStudentCounts] = useState<Record<number, number>>({})
  const [loadingStudents, setLoadingStudents] = useState(false)

  // Fetch student count for each subject
  useEffect(() => {
    if (manageableSubjects.length === 0) return
    setLoadingStudents(true)
    void Promise.all(
      manageableSubjects.map(async (s) => {
        const r = await apiGet<StudentInfo[]>(`/subjects/${s.id}/students/`)
        const data = unwrapList(r.data)
        return { id: s.id, count: data.length }
      }),
    ).then((counts) => {
      const map: Record<number, number> = {}
      counts.forEach(({ id, count }) => { map[id] = count })
      setStudentCounts(map)
      setLoadingStudents(false)
    })
  }, [manageableSubjects])

  const subjectIds = useMemo(() => new Set(manageableSubjects.map((s) => s.id)), [manageableSubjects])
  const myDocs = useMemo(() => documents.filter((d) => subjectIds.has(d.subject)), [documents, subjectIds])
  const myQuizzes = useMemo(() => quizzes.filter((q) => subjectIds.has(q.subject)), [quizzes, subjectIds])
  const totalStudents = useMemo(() => Object.values(studentCounts).reduce((a, b) => a + b, 0), [studentCounts])
  const activeQuizzes = useMemo(() => myQuizzes.filter((q) => q.is_generated).length, [myQuizzes])

  const isLoading = loading || loadingStudents

  if (isLoading) return <LoadingOverlay />

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-white">
      {/* Header */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
        <h2 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">Overview</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/50">
          Welcome back! Track your subjects, students, documents, and quizzes all in one place.
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_1.4fr]">
        <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-400">
              <BookIcon className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">Active</span>
          </div>
          <p className="mt-4 text-sm font-medium text-white/60">Subjects</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-white">{manageableSubjects.length}</p>
          <div className="mt-4 flex h-14 items-end gap-2 rounded-2xl bg-white/5 px-4 pb-4 pt-3">
            {[34, 58, 42, 72].map((h, i) => (
              <span key={i} className="flex-1 rounded-t-2xl bg-sky-500/40" style={{ height: `${h}%`, opacity: 0.4 + i * 0.15 }} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400">
              <UsersIcon className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-400">Enrolled</span>
          </div>
          <p className="mt-4 text-sm font-medium text-white/60">Total Students</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-white">{totalStudents}</p>
          <p className="mt-2 text-xs text-white/40">{manageableSubjects.length} subjects</p>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-400">
              <FileIcon className="h-5 w-5" />
            </div>
            <span className="rounded-full bg-blue-500/20 px-2.5 py-1 text-[11px] font-semibold text-blue-400">{myDocs.length}</span>
          </div>
          <p className="mt-4 text-sm font-medium text-white/60">Documents</p>
          <p className="mt-1 text-4xl font-black tracking-tight text-white">{myDocs.length}</p>
          <div className="mt-4 flex h-14 items-end gap-2 rounded-2xl bg-white/5 px-4 pb-4 pt-3">
            {[44, 68, 52, 80, 60].map((h, i) => (
              <span key={i} className="flex-1 rounded-t-2xl bg-blue-500/40" style={{ height: `${h}%`, opacity: 0.4 + i * 0.12 }} />
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.6rem] border border-sky-500/40 bg-gradient-to-br from-sky-500/30 to-cyan-500/10 p-5 shadow-[0_18px_50px_rgba(14,165,233,0.15)]">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-sky-300/80">
            <Brain className="h-4 w-4" />
            Active Quizzes
          </div>
          <div className="mt-4 text-5xl font-black tracking-tight text-white">{myQuizzes.length}</div>
          <div className="mt-1 text-sm text-white/60">quizzes created</div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/70">
            <span className="rounded-full bg-white/10 px-3 py-1">{activeQuizzes} AI-gen</span>
            <span className="rounded-full bg-white/10 px-3 py-1">{myQuizzes.length - activeQuizzes} manual</span>
          </div>
        </div>
      </div>

      {/* Subjects table + Quick actions */}
      <div className="grid min-h-0 gap-6 xl:grid-cols-[1.5fr_0.7fr]">
        <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
          <div className="border-b border-white/10 px-5 py-4">
            <h3 className="text-xl font-bold tracking-tight text-white">My Subjects</h3>
            <p className="mt-1 text-sm text-white/50">Only subjects assigned to you. You cannot view other teachers&apos; subjects.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase tracking-[0.18em] text-white/40">
                <tr>
                  <th className="px-5 py-4 font-medium text-white/50">Code</th>
                  <th className="px-5 py-4 font-medium text-white/50">Name</th>
                  <th className="px-5 py-4 font-medium text-white/50">Credits</th>
                  <th className="px-5 py-4 font-medium text-white/50">Students</th>
                </tr>
              </thead>
              <tbody>
                {manageableSubjects.length > 0 ? (
                  manageableSubjects.map((s) => (
                    <tr key={s.id} className="border-t border-white/10 transition hover:bg-white/5">
                      <td className="px-5 py-4">
                        <span className="font-semibold text-sky-400">{s.subject_code}</span>
                      </td>
                      <td className="px-5 py-4 font-medium text-white">{s.subject_name}</td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">{s.credits}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${(studentCounts[s.id] ?? 0) > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-white/40'}`}>
                            {studentCounts[s.id] ?? '—'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-5 py-8 text-center text-white/40" colSpan={4}>
                      No subjects assigned yet. Contact your admin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <div className="flex flex-col gap-6">
          {/* Quick actions */}
          <div className="rounded-[1.7rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <h3 className="text-lg font-bold tracking-tight text-white">Quick Actions</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                { label: 'Students', icon: '👥', to: '/dashboard/students' },
                { label: 'Quiz Results', icon: '📊', to: '/dashboard/quiz-results' },
                { label: 'Documents', icon: '📄', to: '/dashboard/documents' },
                { label: 'Quizzes', icon: '🧠', to: '/dashboard/quizzes' },
              ].map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-3 py-4 text-xs font-bold tracking-wide text-white/80 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="text-lg">{a.icon}</span>
                  <span className="mt-2">{a.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent documents */}
          <div className="rounded-[1.7rem] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
            <h3 className="text-lg font-bold tracking-tight text-white">Recent Documents</h3>
            <div className="mt-4 space-y-3">
              {myDocs.slice(0, 5).map((doc) => (
                <div key={doc.id} className="rounded-2xl bg-white/5 p-3 transition hover:bg-white/10">
                  <p className="text-sm font-semibold text-white">{doc.title}</p>
                  <p className="mt-1 text-xs text-white/40">{doc.file_type} &middot; {new Date(doc.created_at).toLocaleDateString('en-US')}</p>
                </div>
              ))}
              {myDocs.length === 0 && (
                <p className="text-sm text-white/30">No documents yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── TeacherDocumentsPage ──────────────────────────────────────────────────────

function TeacherDocumentsPage({
  manageableSubjects,
}: {
  manageableSubjects: SubjectItem[]
}) {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')
  const [searchQuery, setSearchQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formFileType, setFormFileType] = useState('LECTURE')
  const [formFile, setFormFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  // Auto-select first subject
  useEffect(() => {
    if (manageableSubjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(String(manageableSubjects[0].id))
    }
  }, [manageableSubjects, selectedSubjectId])

  // Load documents when subject changes
  useEffect(() => {
    if (selectedSubjectId) {
      void loadDocs()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubjectId])

  async function loadDocs() {
    setLoading(true)
    const result = await apiGet<DocumentItem[]>(`/documents/uploads/?subject_id=${selectedSubjectId}`)
    const docs = unwrapList(result.data)
    setDocuments(docs)
    if (result.error) {
      setMessage(result.error)
      setMessageType('error')
    }
    setLoading(false)
  }

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return documents
      .filter((d) => !q || [d.title, d.description ?? '', d.file_type].join(' ').toLowerCase().includes(q))
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  }, [documents, searchQuery])

  const selectedSubject = useMemo(
    () => manageableSubjects.find((s) => String(s.id) === selectedSubjectId) ?? null,
    [selectedSubjectId, manageableSubjects],
  )

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!formTitle.trim()) { setMessage('Please enter a document title.'); setMessageType('error'); return }
    if (!formFile) { setMessage('Please select a file to upload.'); setMessageType('error'); return }
    if (!selectedSubjectId) { setMessage('Please select a subject first.'); setMessageType('error'); return }

    setSubmitting(true)
    setMessage('')
    setUploadProgress(0)

    const formData = new FormData()
    formData.append('subject', selectedSubjectId)
    formData.append('title', formTitle.trim())
    formData.append('description', formDescription.trim())
    formData.append('file_type', formFileType)
    formData.append('file', formFile)

    const result = await apiUploadWithProgress<DocumentItem>('/documents/uploads/', formData, setUploadProgress)
    if (result.error) {
      setMessage(result.error)
      setMessageType('error')
    } else {
      setMessage('Document uploaded successfully!')
      setMessageType('success')
      setFormTitle('')
      setFormDescription('')
      setFormFileType('LECTURE')
      setFormFile(null)
      setModalOpen(false)
      await loadDocs()
    }
    setSubmitting(false)
    setUploadProgress(0)
  }

  async function handleDelete(docId: number) {
    const prev = documents
    setDocuments((c) => c.filter((d) => d.id !== docId))
    const result = await apiDelete<null>(`/documents/uploads/${docId}/`)
    if (result.error) { setDocuments(prev); setMessage(result.error); setMessageType('error') }
    else { setMessage('Document deleted.'); setMessageType('success') }
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-white">
      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-white sm:text-[2.45rem]">Documents</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            Upload and manage documents (PDF, DOCX, TXT) for your subjects.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-6 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(14,165,233,0.22)] transition hover:bg-sky-400"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="My Subjects" value={manageableSubjects.length} hint="Assigned subjects" tone="blue" icon={BookIcon} />
        <StatCard label="Documents" value={documents.length} hint="For selected subject" tone="blue" icon={FileIcon} />
        <StatCard label="With File" value={documents.filter((d) => Boolean(d.file)).length} hint="Documents with attachments" tone="emerald" icon={Search} />
      </div>

      {message && (
        <div className={`rounded-2xl border px-4 py-3 text-sm ${
          messageType === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
        }`}>
          {message}
        </div>
      )}

      {/* Document table */}
      <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
        <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-white/70 lg:max-w-sm">
            Select Subject
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50 focus:bg-white/10"
            >
              <option value="" className="bg-slate-900">— Select subject —</option>
              {manageableSubjects.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">{s.subject_code} – {s.subject_name}</option>
              ))}
            </select>
          </label>
          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search documents..."
          />
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-[0.18em] text-white/40">
              <tr>
                <th className="px-5 py-4 font-medium text-white/50">Title</th>
                <th className="px-5 py-4 font-medium text-white/50">Type</th>
                <th className="px-5 py-4 font-medium text-white/50">Description</th>
                <th className="px-5 py-4 font-medium text-white/50">Date</th>
                <th className="px-5 py-4 font-medium text-white/50">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSubjectId ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={5}>Please select a subject to view documents.</td></tr>
              ) : loading ? (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={5}>Loading...</td></tr>
              ) : filteredDocs.length > 0 ? filteredDocs.map((doc) => (
                <tr key={doc.id} className="border-t border-white/10 transition hover:bg-white/5">
                  <td className="px-5 py-4 font-semibold text-white">{doc.title}</td>
                  <td className="px-5 py-4">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.05em] text-white/70">{doc.file_type}</span>
                  </td>
                  <td className="px-5 py-4 text-white/50">{doc.description || '—'}</td>
                  <td className="px-5 py-4 text-white/60">{new Date(doc.created_at).toLocaleDateString('en-US')}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      {doc.file && (
                        <a
                          href={doc.file.startsWith('http') ? doc.file : `${API_BASE_URL}${doc.file}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-xs font-semibold text-sky-400 transition hover:bg-sky-500/20"
                        >
                          View
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => { void handleDelete(doc.id) }}
                        className="inline-flex h-9 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td className="px-5 py-8 text-center text-white/40" colSpan={5}>No documents for this subject yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Upload Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-[1.6rem] border border-white/10 bg-[#0f1729] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
                <h2 className="mt-2 text-xl font-bold text-white">Upload Document</h2>
                <p className="mt-1 text-sm text-white/50">
                  {selectedSubject ? `${selectedSubject.subject_code} – ${selectedSubject.subject_name}` : 'Select a subject'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-white/70 lg:max-w-md">
                Subject
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="h-12 rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                >
                  <option value="" className="bg-slate-900">— Select subject —</option>
                  {manageableSubjects.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900">{s.subject_code} – {s.subject_name}</option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-white/70">Document Title</span>
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition placeholder:text-white/30 focus:border-sky-500/50"
                  placeholder="e.g., Chapter 1 Lecture"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-white/70">Description</span>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="min-h-20 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white backdrop-blur-sm outline-none transition placeholder:text-white/30 focus:border-sky-500/50"
                  placeholder="Short description (optional)"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-white/70">Document Type</span>
                <select
                  value={formFileType}
                  onChange={(e) => setFormFileType(e.target.value)}
                  className="h-12 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                >
                  <option value="LECTURE" className="bg-slate-900">Lecture</option>
                  <option value="ASSIGNMENT" className="bg-slate-900">Assignment</option>
                  <option value="EXAM" className="bg-slate-900">Exam</option>
                  <option value="REFERENCE" className="bg-slate-900">Reference</option>
                  <option value="OTHER" className="bg-slate-900">Other</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-white/70">File (PDF, DOCX, TXT)</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setFormFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white
                    file:mr-4 file:rounded-xl file:border-0 file:bg-sky-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
              </label>

              {submitting && uploadProgress > 0 && (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs font-medium text-sky-400">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-sky-500 transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-5 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 min-w-[9rem] items-center justify-center rounded-2xl bg-sky-500 px-5 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (uploadProgress > 0 ? `${uploadProgress}%` : 'Uploading...') : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

// ─── TeacherQuizzesPage ────────────────────────────────────────────────────────

function TeacherQuizzesPage({
  manageableSubjects,
}: {
  manageableSubjects: SubjectItem[]
}) {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error'>('success')
  const [searchQuery, setSearchQuery] = useState('')
  const [mode, setMode] = useState<'manual' | 'ai'>('manual')
  const [submitting, setSubmitting] = useState(false)

  // Manual form
  const [manualTitle, setManualTitle] = useState('')
  const [manualDescription, setManualDescription] = useState('')
  const [manualChapter, setManualChapter] = useState('')

  // AI form
  const [aiTitle, setAiTitle] = useState('')
  const [aiDescription, setAiDescription] = useState('')
  const [aiChapter, setAiChapter] = useState('')
  const [aiTopic, setAiTopic] = useState('')
  const [aiCount, setAiCount] = useState('5')

  useEffect(() => {
    if (manageableSubjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(String(manageableSubjects[0].id))
    }
  }, [manageableSubjects, selectedSubjectId])

  useEffect(() => {
    if (selectedSubjectId) {
      void loadQuizzes()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubjectId])

  async function loadQuizzes() {
    setLoading(true)
    const result = await apiGet<QuizItem[]>(`/chat/quizzes/?subject_id=${selectedSubjectId}`)
    const qs = unwrapList(result.data)
    setQuizzes(qs)
    if (result.error) { setMessage(result.error); setMessageType('error') }
    setLoading(false)
  }

  const filteredQuizzes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return quizzes
      .filter((quiz) => !q || [quiz.title, quiz.description ?? '', quiz.chapter ?? ''].join(' ').toLowerCase().includes(q))
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  }, [quizzes, searchQuery])

  const selectedSubject = useMemo(
    () => manageableSubjects.find((s) => String(s.id) === selectedSubjectId) ?? null,
    [selectedSubjectId, manageableSubjects],
  )

  async function handleManualSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!selectedSubject || !manualTitle.trim()) { setMessage('Please enter a quiz title.'); setMessageType('error'); return }
    setSubmitting(true)
    setMessage('')
    const result = await apiPost<QuizItem>('/chat/quizzes/', {
      subject: selectedSubject.id,
      title: manualTitle.trim(),
      description: manualDescription.trim(),
      chapter: manualChapter.trim(),
      questions: [{ question: 'Sample question', options: ['A', 'B', 'C', 'D'], correct_option: 'A', explanation: '' }],
      is_active: true,
    })
    if (result.error) { setMessage(result.error); setMessageType('error') }
    else {
      setMessage('Quiz created successfully!')
      setMessageType('success')
      setManualTitle(''); setManualDescription(''); setManualChapter('')
      await loadQuizzes()
    }
    setSubmitting(false)
  }

  async function handleAiGenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!selectedSubject) { setMessage('Please select a subject first.'); setMessageType('error'); return }
    setSubmitting(true)
    setMessage('')
    const result = await apiPost<QuizItem>('/chat/quizzes/generate/', {
      subject_code: selectedSubject.subject_code,
      title: aiTitle.trim(),
      description: aiDescription.trim(),
      chapter: aiChapter.trim(),
      topic: aiTopic.trim(),
      num_questions: aiCount,
    })
    if (result.error) { setMessage(result.error); setMessageType('error') }
    else {
      setMessage('Quiz generated by AI successfully!')
      setMessageType('success')
      setAiTitle(''); setAiDescription(''); setAiChapter(''); setAiTopic(''); setAiCount('5')
      await loadQuizzes()
    }
    setSubmitting(false)
  }

  async function handleDelete(quizId: number) {
    const prev = quizzes
    setQuizzes((q) => q.filter((quiz) => quiz.id !== quizId))
    const result = await apiDelete<null>(`/chat/quizzes/${quizId}/`)
    if (result.error) { setQuizzes(prev); setMessage(result.error); setMessageType('error') }
    else { setMessage('Quiz deleted.'); setMessageType('success') }
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-white">
      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-sky-400/80">Teacher</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-white sm:text-[2.45rem]">Quizzes</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
            Create quizzes manually or use AI to generate them automatically for your subjects.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition ${
              mode === 'manual'
                ? 'bg-sky-500 text-white shadow-[0_14px_28px_rgba(14,165,233,0.22)]'
                : 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
            }`}
          >
            Manual Create
          </button>
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition ${
              mode === 'ai'
                ? 'bg-white text-slate-900 shadow-[0_14px_28px_rgba(255,255,255,0.15)]'
                : 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
            }`}
          >
            AI Generate
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="My Subjects" value={manageableSubjects.length} hint="Assigned subjects" tone="blue" icon={BookIcon} />
        <StatCard label="Quizzes" value={quizzes.length} hint="Total quizzes" tone="blue" icon={Brain} />
        <StatCard label="AI Generated" value={quizzes.filter((q) => q.is_generated).length} hint="By AI" tone="emerald" icon={Brain} />
        <StatCard label="Manual" value={quizzes.filter((q) => !q.is_generated).length} hint="Created manually" tone="amber" icon={Brain} />
      </div>

      {message && (
        <div className={`rounded-2xl border px-4 py-3 text-sm ${
          messageType === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
        }`}>
          {message}
        </div>
      )}

      {/* Subject selector */}
      <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
        <div className="flex flex-col gap-4 border-b border-white/10 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-white/70 lg:max-w-sm">
            Select Subject
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
            >
              <option value="" className="bg-slate-900">— Select subject —</option>
              {manageableSubjects.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900">{s.subject_code} – {s.subject_name}</option>
              ))}
            </select>
          </label>
          <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search quizzes..." />
        </div>
        <div className="border-b border-white/10 px-5 py-3 text-sm text-white/50">
          {selectedSubject
            ? `Viewing quizzes for: ${selectedSubject.subject_code} – ${selectedSubject.subject_name}`
            : 'Please select a subject'}
        </div>
      </SectionCard>

      {/* Quiz form + list */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.9fr]">
        {/* Create form */}
        <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
          <div className="border-b border-white/10 px-5 py-4">
            <p className="text-sm font-semibold text-white">
              {mode === 'manual' ? 'Create Quiz Manually' : 'Generate Quiz with AI'}
            </p>
            <p className="mt-1 text-sm text-white/50">
              {mode === 'manual'
                ? 'Enter title and details to create a quiz manually.'
                : 'Use AI to automatically generate a quiz from your subject materials.'}
            </p>
          </div>

          {mode === 'manual' ? (
            <form className="space-y-4 px-5 py-5" onSubmit={handleManualSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-white/70">
                  Quiz Title
                  <input
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                    placeholder="e.g., Midterm Exam"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-white/70">
                  Chapter
                  <input
                    value={manualChapter}
                    onChange={(e) => setManualChapter(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                    placeholder="e.g., Chapter 1"
                  />
                </label>
              </div>
              <label className="space-y-2 text-sm font-medium text-white/70">
                Description
                <textarea
                  value={manualDescription}
                  onChange={(e) => setManualDescription(e.target.value)}
                  className="min-h-[80px] w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                  placeholder="Short description (optional)"
                />
              </label>
              <div className="flex justify-end border-t border-white/10 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-6 text-sm font-semibold text-white transition hover:bg-sky-400 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Creating...' : 'Create Quiz'}
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-4 px-5 py-5" onSubmit={handleAiGenerate}>
              <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4 text-sm text-sky-300/80">
                AI will use documents from the selected subject to automatically generate a quiz based on your topic.
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-white/70">
                  Title
                  <input
                    value={aiTitle}
                    onChange={(e) => setAiTitle(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                    placeholder="e.g., AI Quiz - Chapter 1"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-white/70">
                  Chapter
                  <input
                    value={aiChapter}
                    onChange={(e) => setAiChapter(e.target.value)}
                    className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                    placeholder="e.g., Chapter 2"
                  />
                </label>
              </div>
              <label className="space-y-2 text-sm font-medium text-white/70">
                Topic / Review Content
                <input
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                  placeholder="e.g., Review Chapter 2, basic principles..."
                />
              </label>
              <label className="space-y-2 text-sm font-medium text-white/70">
                Number of Questions
                <input
                  value={aiCount}
                  onChange={(e) => setAiCount(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-white backdrop-blur-sm outline-none transition focus:border-sky-500/50"
                  placeholder="5"
                />
              </label>
              <div className="flex justify-end border-t border-white/10 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-semibold text-slate-900 transition hover:bg-white/90 disabled:opacity-50"
                >
                  <Brain className="h-4 w-4" />
                  {submitting ? 'Generating...' : 'Generate with AI'}
                </button>
              </div>
            </form>
          )}
        </SectionCard>

        {/* Quiz list */}
        <SectionCard className="overflow-hidden !rounded-2xl !border-white/10 !bg-white/5 !backdrop-blur-sm">
          <div className="border-b border-white/10 px-5 py-4">
            <p className="text-sm font-semibold text-white">Quiz List</p>
          </div>
          <div className="px-5 py-5">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <SkeletonBlock key={i} className="h-24" />
                ))}
              </div>
            ) : filteredQuizzes.length > 0 ? (
              <div className="space-y-3">
                {filteredQuizzes.map((quiz) => (
                  <div key={quiz.id} className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4 transition hover:bg-white/10">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-white">{quiz.title}</p>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${quiz.is_generated ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'}`}>
                            {quiz.is_generated ? 'AI' : 'Manual'}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-white/50">{quiz.description || 'No description.'}</p>
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-white/40">
                          <span className="rounded-full bg-white/5 px-2.5 py-1">Chapter: {quiz.chapter || '—'}</span>
                          <span className="rounded-full bg-white/5 px-2.5 py-1">Questions: {quiz.question_count ?? 0}</span>
                          <span className="rounded-full bg-white/5 px-2.5 py-1">{new Date(quiz.created_at).toLocaleDateString('en-US')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { void handleDelete(quiz.id) }}
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 text-sm font-medium text-rose-400 transition hover:bg-rose-500/20"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[1.35rem] border border-dashed border-white/10 bg-white/5 p-6 text-center text-sm text-white/40">
                No quizzes for this subject yet.
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </section>
  )
}

// ─── Main TeacherDashboardPage ─────────────────────────────────────────────────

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

/* ─── Page ─────────────────────────────────────────────────────── */
export function TeacherDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [accountInfoOpen, setAccountInfoOpen] = useState(false)
  const [dataLoading, setDataLoading] = useState(true)
  const userMenuRef = useRef<HTMLDivElement | null>(null)
  const currentRole = getAuthRole()
  const displayName = getAuthDisplayName() ?? 'Teacher'
  const email = getAuthEmail() ?? ''

  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'TEACHER') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  // Load all data on mount
  useEffect(() => {
    async function loadData() {
      setDataLoading(true)
      const [subjectsRes, documentsRes, quizzesRes, meRes] = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
        apiGet<QuizItem[]>('/chat/quizzes/'),
        apiGet<UserProfile>('/users/me/'),
      ])
      const subs = unwrapList(subjectsRes.data)
      const docs = unwrapList(documentsRes.data)
      const qs = unwrapList(quizzesRes.data)
      setSubjects(subs)
      setDocuments(docs)
      setQuizzes(qs)
      setCurrentUser((meRes.data && !Array.isArray(meRes.data) && !('results' in meRes.data)) ? meRes.data : null)
      setDataLoading(false)
    }
    void loadData()
  }, [])

  // Close menu on outside click
  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false)
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setUserMenuOpen(false); setAccountInfoOpen(false) }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  // Subjects assigned to this teacher (filtered by teachers[] on the subject)
  const manageableSubjects = useMemo(() => {
    if (!currentUser?.id) return subjects
    const assigned = subjects.filter((s) => s.teachers?.includes(currentUser.id))
    return assigned.length > 0 ? assigned : subjects
  }, [currentUser, subjects])

  return (
    <DashboardShell title="Teacher Dashboard" subtitle="">
      <div className="grid flex-1 min-h-0 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">

        {/* ─── Sidebar ──────────────────────────────────────────── */}
        <aside className="sticky top-0 flex h-fit min-h-[calc(100vh-11.5rem)] flex-col self-start rounded-[1.7rem] border border-white/10 bg-white/5 p-4 text-white backdrop-blur-sm">

          {/* Brand header */}
          <div className="rounded-[1.4rem] border border-sky-500/30 bg-[linear-gradient(135deg,rgba(14,165,233,0.35),rgba(2,132,199,0.18))] p-4 shadow-[0_8px_24px_rgba(14,165,233,0.15)]">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500 text-lg font-bold text-white shadow-[0_8px_24px_rgba(14,165,233,0.35)]">
                TC
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-white/60">Workspace</p>
                <p className="mt-1 text-sm font-semibold text-white">Teacher</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="mt-4 space-y-2">
            {teacherNavItems.map((item, index) => {
              const Icon = item.icon
              const isFirst = index === 0

              if (item.to === '/chat') {
                return (
                  <a
                    key={item.label}
                    href={item.to}
                    className="group flex items-center gap-3 rounded-[1.15rem] border border-dashed border-sky-400/40 bg-transparent px-3 py-3 text-white/65 transition hover:border-sky-300 hover:bg-white/5 hover:text-white"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/70 transition group-hover:bg-white/10">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div className="mt-0.5 text-xs text-white/50">{item.description}</div>
                    </div>
                  </a>
                )
              }

              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={isFirst}
                  className={({ isActive }) =>
                    [
                      'group flex items-center gap-3 rounded-[1.15rem] border px-3 py-3 transition',
                      isActive
                        ? 'border-sky-500 bg-sky-500/20 text-white shadow-[0_8px_20px_rgba(14,165,233,0.2)]'
                        : 'border-dashed border-sky-400/40 bg-transparent text-white/65 hover:border-sky-300 hover:bg-white/5 hover:text-white',
                    ].join(' ')
                  }
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-current/10 bg-white/5 text-white/70 transition group-hover:bg-white/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="mt-0.5 text-xs text-white/50">{item.description}</div>
                  </div>
                </NavLink>
              )
            })}
          </nav>

          {/* User menu */}
          <div ref={userMenuRef} className="mt-auto pt-4">
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex w-full items-center gap-3 rounded-[1.15rem] border border-white/10 bg-white/5 px-3 py-3 text-left transition hover:bg-white/10"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sm font-bold text-slate-900 shadow-sm">
                  {displayName ? displayName.slice(0, 2).toUpperCase() : 'TC'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{displayName}</div>
                  <div className="mt-0.5 text-xs uppercase tracking-[0.25em] text-white/45">TEACHER</div>
                  {email && <div className="mt-1 truncate text-xs text-white/45">{email}</div>}
                </div>
                <ChevronDown className={`h-4 w-4 shrink-0 text-white/30 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="absolute bottom-[calc(100%+0.6rem)] left-0 right-0 z-30 overflow-hidden rounded-[1rem] border border-white/10 bg-[#0f1729] p-1 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); setAccountInfoOpen((v) => !v) }}
                    className="flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2.5 text-left text-sm text-white/85 transition hover:bg-white/10"
                  >
                    <CircleUserRound className="h-4 w-4 text-white/65" />
                    Account Info
                  </button>
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); clearAuthSession(); window.location.assign('/login') }}
                    className="flex w-full items-center gap-2 rounded-[0.85rem] px-3 py-2.5 text-left text-sm text-red-300 transition hover:bg-red-500/15"
                  >
                    <LogOut className="h-4 w-4 text-red-300" />
                    Logout
                  </button>
                </div>
              )}

              {accountInfoOpen && (
                <div className="absolute bottom-[calc(100%+0.6rem)] left-0 right-0 z-20 mb-[7.8rem] rounded-[1rem] border border-white/10 bg-[#0f1729] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.3)]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-white/40">Account Info</p>
                  <p className="mt-2 text-sm font-semibold text-white">{displayName}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.22em] text-white/50">TEACHER</p>
                  <p className="mt-2 text-xs text-white/60">{email}</p>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* ─── Main content ────────────────────────────────────── */}
        <main className="min-h-[calc(100vh-11.5rem)] overflow-visible rounded-[1.7rem] border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <Routes>
            <Route
              index
              element={
                <TeacherOverviewPage
                  manageableSubjects={manageableSubjects}
                  documents={documents}
                  quizzes={quizzes}
                  loading={dataLoading}
                />
              }
            />
            <Route
              path="students"
              element={<TeacherStudentsPage manageableSubjects={manageableSubjects} />}
            />
            <Route
              path="quiz-results"
              element={<TeacherQuizResultsPage manageableSubjects={manageableSubjects} />}
            />
            <Route
              path="documents"
              element={<TeacherDocumentsPage manageableSubjects={manageableSubjects} />}
            />
            <Route
              path="quizzes"
              element={<TeacherQuizzesPage manageableSubjects={manageableSubjects} />}
            />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </DashboardShell>
  )
}
