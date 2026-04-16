import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { IconBook, IconFileDescription, IconCalendarEvent, IconBrain, IconUpload, IconChevronRight, IconClock } from '@tabler/icons-react'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../components/dashboard/Accordion'
import {
  ActivityRow,
  CompactStat,
  InputField,
  MetricCard,
  MiniList,
  teacherLinks,
} from '../components/teacher/TeacherDashboardParts'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiPost, apiUpload } from '../lib/dashboardApi'

/* ─── Types ─────────────────────────────────────────────────────── */
interface SubjectItem {
  id: number; subject_code: string; subject_name: string; description: string; credits: number
  teachers?: number[]; active_students_count?: number
}
interface DocumentItem {
  id: number; subject: number; title: string; file_type: string; created_at: string
}
interface ScheduleItem {
  id: number; subject: number; title: string; exam_type: string; exam_date: string; room: string
}
interface QuizItem {
  id: number; subject: number; title: string; question_count?: number; created_at: string; is_generated?: boolean
}

/* ─── Fallbacks ─────────────────────────────────────────────────── */
const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', description: 'Fundamentals of computing', credits: 3, teachers: [2], active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', description: 'RAG and prompt workflows', credits: 4, teachers: [2], active_students_count: 12 },
]
const fallbackDocuments: DocumentItem[] = [
  { id: 1, subject: 1, title: 'Lecture 01 - Introduction', file_type: 'LECTURE', created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'RAG Architecture Notes', file_type: 'REFERENCE', created_at: new Date().toISOString() },
]
const fallbackSchedules: ScheduleItem[] = [
  { id: 1, subject: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18', room: 'A1' },
  { id: 2, subject: 2, title: 'Final AI201', exam_type: 'FINAL', exam_date: '2026-05-10', room: 'B2' },
]
const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Chapter 1 Review', question_count: 5, created_at: new Date().toISOString(), is_generated: true },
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

/* ─── Page ─────────────────────────────────────────────────────── */
export function TeacherDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [notes, setNotes] = useState<Record<string, boolean>>({})
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'upload' | 'quiz'>('upload')

  const [docSubjectId, setDocSubjectId] = useState('')
  const [docTitle, setDocTitle] = useState('')
  const [docDescription, setDocDescription] = useState('')
  const [docFileType, setDocFileType] = useState('LECTURE')
  const [docFile, setDocFile] = useState<File | null>(null)
  const [docMsg, setDocMsg] = useState('')
  const [docLoading, setDocLoading] = useState(false)

  const [quizSubjectCode, setQuizSubjectCode] = useState('')
  const [quizTitle, setQuizTitle] = useState('')
  const [quizDescription, setQuizDescription] = useState('')
  const [quizChapter, setQuizChapter] = useState('')
  const [quizNumQuestions, setQuizNumQuestions] = useState('5')
  const [quizMsg, setQuizMsg] = useState('')
  const [quizLoading, setQuizLoading] = useState(false)

  const currentRole = getAuthRole()
  if (!hasAuthToken()) return <Navigate to="/login" replace />
  if (currentRole && currentRole !== 'TEACHER') return <Navigate to={resolvePostAuthRoute(currentRole)} replace />

  useEffect(() => {
    Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
      apiGet<QuizItem[]>('/chat/quizzes/'),
    ]).then(([sr, dr, scr, qr]) => {
      setSubjects(sr.data ?? fallbackSubjects)
      setDocuments(dr.data ?? fallbackDocuments)
      setSchedules(scr.data ?? fallbackSchedules)
      setQuizzes(qr.data ?? fallbackQuizzes)
      setNotes({ subjects: !sr.error, documents: !dr.error, schedules: !scr.error, quizzes: !qr.error })
    })
  }, [])

  useEffect(() => {
    if (!docSubjectId && subjects.length > 0) setDocSubjectId(String(subjects[0].id))
    if (!quizSubjectCode && subjects.length > 0) setQuizSubjectCode(subjects[0].subject_code)
  }, [subjects])

  const q = search.trim().toLowerCase()
  const filteredSubjects  = subjects.filter(s  => `${s.subject_code} ${s.subject_name} ${s.description}`.toLowerCase().includes(q))
  const filteredDocuments = documents.filter(d => `${d.title} ${d.file_type}`.toLowerCase().includes(q))
  const filteredSchedules = schedules.filter(s => `${s.title} ${s.exam_type} ${s.room}`.toLowerCase().includes(q))
  const filteredQuizzes  = quizzes.filter(qq => `${qq.title} ${qq.question_count ?? 0}`.toLowerCase().includes(q))

  const summary = useMemo(() => ({
    subjects:  subjects.length,
    documents: documents.length,
    schedules: schedules.length,
    quizzes:   quizzes.length,
  }), [subjects, documents, schedules, quizzes])

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!docFile || !docSubjectId) { setDocMsg('⚠️ Chọn subject và file trước.'); return }
    setDocLoading(true); setDocMsg('')
    const fd = new FormData()
    fd.append('subject', docSubjectId)
    fd.append('title', docTitle)
    fd.append('description', docDescription)
    fd.append('file_type', docFileType)
    fd.append('file', docFile)
    const res = await apiUpload<DocumentItem>('/documents/uploads/', fd)
    setDocLoading(false)
    if (res.error) setDocMsg(`❌ ${res.error}`)
    else {
      setDocMsg('✅ Document uploaded successfully.')
      setDocFile(null); setDocTitle(''); setDocDescription(''); setDocFileType('LECTURE')
    }
  }

  async function handleQuiz(e: React.FormEvent) {
    e.preventDefault()
    if (!quizSubjectCode) { setQuizMsg('⚠️ Chọn subject trước.'); return }
    setQuizLoading(true); setQuizMsg('')
    const res = await apiPost<QuizItem>('/chat/quizzes/generate/', {
      subject_code: quizSubjectCode, title: quizTitle,
      description: quizDescription, chapter: quizChapter, num_questions: quizNumQuestions,
    })
    setQuizLoading(false)
    if (res.error) setQuizMsg(`❌ ${res.error}`)
    else {
      setQuizMsg('✅ Quiz generated successfully.')
      setQuizTitle(''); setQuizDescription(''); setQuizChapter(''); setQuizNumQuestions('5')
    }
  }

  return (
    <DashboardShell
      title="Teacher Workspace"
      subtitle="Quản lý tài liệu, quiz và theo dõi dữ liệu lớp học trong một không gian tập trung."
    >
      <div className="grid gap-6 lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr]">

        {/* ── Sidebar ─────────────────────────────────────────────── */}
        <DashboardSidebar
          title="Teacher Hub"
          description="Tìm kiếm và xem nhanh dữ liệu."
          links={teacherLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects, docs..."
          stats={[
            { label: 'Subjects',   value: String(summary.subjects) },
            { label: 'Documents',  value: String(summary.documents) },
            { label: 'Schedules',  value: String(summary.schedules) },
            { label: 'Quizzes',    value: String(summary.quizzes) },
          ]}
        />

        {/* ── Main content ─────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard label="Subjects"  value={summary.subjects}  accent="sky"    icon={IconBook} />
            <MetricCard label="Documents" value={summary.documents} accent="sky"    icon={IconFileDescription} />
            <MetricCard label="Schedules" value={summary.schedules} accent="violet" icon={IconCalendarEvent} />
            <MetricCard label="Quizzes"   value={summary.quizzes}   accent="amber"  icon={IconBrain} />
          </div>

          {/* Action card */}
          <div className="glass-card overflow-hidden">
            <div className="flex gap-1 border-b border-white/[0.07] p-1">
              {([['upload', IconUpload, 'Upload Document'], ['quiz', IconBrain, 'Generate Quiz']] as const).map(([tab, Icon, label]) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    activeTab === tab
                      ? tab === 'upload' ? 'bg-sky-500/20 text-sky-200' : 'bg-violet-500/20 text-violet-200'
                      : 'text-white/40 hover:bg-white/[0.05] hover:text-white/70'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'upload' && (
              <form className="space-y-4 p-5" onSubmit={handleUpload}>
                <div className="grid gap-4 lg:grid-cols-2">
                  <InputField label="Subject" value={docSubjectId} onChange={setDocSubjectId} type="select"
                    options={subjects.map(s => ({ label: `${s.subject_code} — ${s.subject_name}`, value: String(s.id) }))} />
                  <InputField label="Title" value={docTitle} onChange={setDocTitle} placeholder="Lecture 01" />
                </div>
                <InputField label="Description" value={docDescription} onChange={setDocDescription} placeholder="Mô tả ngắn về tài liệu..." textarea />
                <div className="grid gap-4 lg:grid-cols-2">
                  <InputField label="File type" value={docFileType} onChange={setDocFileType} type="select"
                    options={[
                      { label: '📄 Lecture', value: 'LECTURE' },
                      { label: '📝 Assignment', value: 'ASSIGNMENT' },
                      { label: '📋 Exam Paper', value: 'EXAM' },
                      { label: '📖 Reference', value: 'REFERENCE' },
                      { label: '📎 Other', value: 'OTHER' },
                    ]} />
                  <div className="flex flex-col gap-2">
                    <label className="text-[12px] font-medium uppercase tracking-[0.18em] text-white/40">File</label>
                    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3">
                      <IconUpload className="h-5 w-5 shrink-0 text-white/30" />
                      <label className="cursor-pointer text-sm text-sky-400 hover:text-sky-300">
                        {docFile ? docFile.name : 'Choose file (PDF, DOCX, TXT)...'}
                        <input type="file" accept=".pdf,.docx,.txt" className="hidden"
                          onChange={e => setDocFile(e.target.files?.[0] ?? null)} />
                      </label>
                    </div>
                  </div>
                </div>
                <button type="submit" disabled={docLoading}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-500 font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60">
                  {docLoading
                    ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Uploading...</>
                    : <><IconUpload className="h-4 w-4" />Upload to Knowledge Base</>}
                </button>
                {docMsg && (
                  <p className={`rounded-xl border px-4 py-3 text-sm ${
                    docMsg.startsWith('✅') ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                  }`}>{docMsg}</p>
                )}
              </form>
            )}

            {activeTab === 'quiz' && (
              <form className="space-y-4 p-5" onSubmit={handleQuiz}>
                <div className="grid gap-4 lg:grid-cols-2">
                  <InputField label="Subject" value={quizSubjectCode} onChange={setQuizSubjectCode} type="select"
                    options={subjects.map(s => ({ label: `${s.subject_code} — ${s.subject_name}`, value: s.subject_code }))} />
                  <InputField label="Quiz title" value={quizTitle} onChange={setQuizTitle} placeholder="Chapter 2 review" />
                </div>
                <InputField label="Description" value={quizDescription} onChange={setQuizDescription} placeholder="Mô tả quiz..." textarea />
                <div className="grid gap-4 lg:grid-cols-3">
                  <InputField label="Chapter" value={quizChapter} onChange={setQuizChapter} placeholder="2" />
                  <InputField label="Num. questions" value={quizNumQuestions} onChange={setQuizNumQuestions} placeholder="5" />
                </div>
                <button type="submit" disabled={quizLoading}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-500 font-semibold text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-60">
                  {quizLoading
                    ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />Generating...</>
                    : <><IconBrain className="h-4 w-4" />Generate Quiz with AI</>}
                </button>
                {quizMsg && (
                  <p className={`rounded-xl border px-4 py-3 text-sm ${
                    quizMsg.startsWith('✅') ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                  }`}>{quizMsg}</p>
                )}
              </form>
            )}
          </div>

          {/* Data accordion */}
          <Accordion type="multiple" defaultValue={['subjects', 'documents']}>
            <AccordionItem value="subjects" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10"><IconBook className="h-4 w-4 text-sky-300" /></span>
                  <span className="text-[15px] font-semibold text-white">My Subjects</span>
                  <span className="ml-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-xs font-semibold text-sky-300">{filteredSubjects.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredSubjects.map(s => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{s.subject_code} — {s.subject_name}</p>
                        <p className="mt-0.5 text-xs text-white/40">{s.credits} credits · {s.description}</p>
                      </div>
                      <div className="ml-3 flex flex-col items-end gap-1">
                        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">{s.active_students_count ?? 0} SV</span>
                        <span className="text-[10px] uppercase tracking-wider text-white/25">{s.subject_code}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="documents" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10"><IconFileDescription className="h-4 w-4 text-sky-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Documents</span>
                  <span className="ml-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">{filteredDocuments.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredDocuments.map(d => (
                    <div key={d.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{d.title}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                          <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5">{d.file_type}</span>
                          {new Date(d.created_at).toLocaleDateString('vi-VN')}
                        </p>
                      </div>
                      <IconChevronRight className="ml-2 h-4 w-4 shrink-0 text-white/20" />
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="schedules" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10"><IconCalendarEvent className="h-4 w-4 text-violet-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Exam Schedules</span>
                  <span className="ml-1.5 rounded-full border border-violet-400/30 bg-violet-400/10 px-2.5 py-0.5 text-xs font-semibold text-violet-300">{filteredSchedules.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredSchedules.map(s => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{s.title}</p>
                        <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40"><IconClock className="h-3 w-3" />{s.exam_date} · {s.room}</p>
                      </div>
                      <span className={`ml-3 shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                        s.exam_type === 'FINAL' ? 'border-violet-400/30 bg-violet-400/10 text-violet-300' : 'border-sky-400/30 bg-sky-400/10 text-sky-300'
                      }`}>{s.exam_type}</span>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="quizzes" className="glass-card mb-3 overflow-hidden px-5">
              <AccordionTrigger>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10"><IconBrain className="h-4 w-4 text-amber-300" /></span>
                  <span className="text-[15px] font-semibold text-white">Quizzes</span>
                  <span className="ml-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">{filteredQuizzes.length}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {filteredQuizzes.map(qq => (
                    <div key={qq.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{qq.title}</p>
                        <p className="mt-0.5 text-xs text-white/40">{qq.question_count ?? 0} questions · {new Date(qq.created_at).toLocaleDateString('vi-VN')}</p>
                      </div>
                      {qq.is_generated && <span className="ml-3 shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-300">AI</span>}
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          {/* Sync status */}
          <div className="glass-card p-5">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-white/40">API Sync Status</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
