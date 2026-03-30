import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiPost, apiUpload } from '../lib/dashboardApi'
import type { ReactNode } from 'react'

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  description: string
  credits: number
  teachers?: number[]
  active_students_count?: number
}

interface DocumentItem {
  id: number
  subject: number
  title: string
  file_type: string
  created_at: string
}

interface ScheduleItem {
  id: number
  subject: number
  title: string
  exam_type: string
  exam_date: string
  room: string
}

interface QuizItem {
  id: number
  subject: number
  title: string
  question_count?: number
  created_at: string
  is_generated?: boolean
}

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Intro to Computer Science', description: 'Fundamentals of computing', credits: 3, teachers: [2], active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'Applied AI', description: 'RAG and prompt workflows', credits: 4, teachers: [2], active_students_count: 12 },
]

const fallbackDocuments: DocumentItem[] = [
  { id: 1, subject: 1, title: 'Lecture 01', file_type: 'LECTURE', created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'RAG Notes', file_type: 'REFERENCE', created_at: new Date().toISOString() },
]

const fallbackSchedules: ScheduleItem[] = [
  { id: 1, subject: 1, title: 'Midterm CS101', exam_type: 'MIDTERM', exam_date: '2026-04-18', room: 'A1' },
  { id: 2, subject: 2, title: 'Final AI201', exam_type: 'FINAL', exam_date: '2026-05-10', room: 'B2' },
]

const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Chapter 1 Review', question_count: 5, created_at: new Date().toISOString(), is_generated: true },
]

export function TeacherDashboardPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [notes, setNotes] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [documentSubjectId, setDocumentSubjectId] = useState('')
  const [documentTitle, setDocumentTitle] = useState('')
  const [documentDescription, setDocumentDescription] = useState('')
  const [documentFileType, setDocumentFileType] = useState('LECTURE')
  const [documentFile, setDocumentFile] = useState<File | null>(null)
  const [documentMessage, setDocumentMessage] = useState('')
  const [documentLoading, setDocumentLoading] = useState(false)
  const [quizSubjectCode, setQuizSubjectCode] = useState('')
  const [quizTitle, setQuizTitle] = useState('')
  const [quizDescription, setQuizDescription] = useState('')
  const [quizChapter, setQuizChapter] = useState('')
  const [quizNumQuestions, setQuizNumQuestions] = useState('5')
  const [quizMessage, setQuizMessage] = useState('')
  const [quizLoading, setQuizLoading] = useState(false)
  const currentRole = getAuthRole()

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (currentRole && currentRole !== 'TEACHER') {
    return <Navigate to={resolvePostAuthRoute(currentRole)} replace />
  }

  useEffect(() => {
    async function load() {
      const results = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
        apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
        apiGet<QuizItem[]>('/chat/quizzes/'),
      ])

      const [subjectsResult, documentsResult, schedulesResult, quizzesResult] = results
      setSubjects(subjectsResult.data ?? fallbackSubjects)
      setDocuments(documentsResult.data ?? fallbackDocuments)
      setSchedules(schedulesResult.data ?? fallbackSchedules)
      setQuizzes(quizzesResult.data ?? fallbackQuizzes)

      setNotes([
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects loaded from backend',
        documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents loaded from backend',
        schedulesResult.error ? `Schedules: ${schedulesResult.error}` : 'Schedules loaded from backend',
        quizzesResult.error ? `Quizzes: ${quizzesResult.error}` : 'Quizzes loaded from backend',
      ])
    }

    load()
  }, [])

  useEffect(() => {
    if (!quizSubjectCode && subjects.length > 0) {
      setQuizSubjectCode(subjects[0].subject_code)
    }
    if (!documentSubjectId && subjects.length > 0) {
      setDocumentSubjectId(String(subjects[0].id))
    }
  }, [subjects, quizSubjectCode, documentSubjectId])

  const normalizedSearch = search.trim().toLowerCase()

  const filteredSubjects = useMemo(
    () => subjects.filter((subject) => [subject.subject_code, subject.subject_name, subject.description].join(' ').toLowerCase().includes(normalizedSearch)),
    [subjects, normalizedSearch]
  )

  const filteredDocuments = useMemo(
    () => documents.filter((document) => [document.title, document.file_type, String(document.subject)].join(' ').toLowerCase().includes(normalizedSearch)),
    [documents, normalizedSearch]
  )

  const filteredSchedules = useMemo(
    () => schedules.filter((schedule) => [schedule.title, schedule.exam_type, schedule.exam_date, schedule.room].join(' ').toLowerCase().includes(normalizedSearch)),
    [schedules, normalizedSearch]
  )

  const filteredQuizzes = useMemo(
    () => quizzes.filter((quiz) => [quiz.title, String(quiz.question_count ?? 0)].join(' ').toLowerCase().includes(normalizedSearch)),
    [quizzes, normalizedSearch]
  )

  const summary = useMemo(() => ({
    subjects: subjects.length,
    documents: documents.length,
    schedules: schedules.length,
    quizzes: quizzes.length,
  }), [subjects, documents, schedules, quizzes])

  return (
    <DashboardShell
      title="Teacher Workspace"
      subtitle="Quản lý tài liệu, quiz, lịch thi và dữ liệu lớp học trong một màn hình gọn."
      accent="from-sky-500/20 via-cyan-500/10 to-transparent"
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Teacher Console"
          description="Tập trung vào tài liệu, quiz và lịch thi."
          links={teacherLinks}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search subjects, docs, quizzes..."
          stats={[
            { label: 'Subjects', value: String(summary.subjects) },
            { label: 'Docs', value: String(summary.documents) },
            { label: 'Quizzes', value: String(summary.quizzes) },
            { label: 'Schedules', value: String(summary.schedules) },
          ]}
          footer={
            <div className="text-sm text-white/65">Backend support: document upload and quiz generation.</div>
          }
        />

        <div className="grid min-h-0 gap-6 xl:grid-cols-[1.35fr_0.92fr]">
          <div className="min-h-0 space-y-6 overflow-y-auto pr-1">
            <div className="rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.2)]">
              <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Dash feed</p>
              <h2 className="mt-3 text-3xl font-black tracking-tight text-white">Teacher Workspace</h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">
                Theo dõi môn học, tài liệu, lịch thi và quizzes do backend trả về trong một màn hình tập trung.
              </p>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <Section title="Upload to Knowledge Base" description="Upload tài liệu PDF, DOCX, TXT cho môn học bạn phụ trách.">
                  <form
                    className="space-y-4 rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 p-4"
                    onSubmit={async (event) => {
                      event.preventDefault()
                      if (!documentFile || !documentSubjectId) {
                        setDocumentMessage('Chọn subject và file trước.')
                        return
                      }

                      setDocumentLoading(true)
                      setDocumentMessage('')

                      const formData = new FormData()
                      formData.append('subject', documentSubjectId)
                      formData.append('title', documentTitle)
                      formData.append('description', documentDescription)
                      formData.append('file_type', documentFileType)
                      formData.append('file', documentFile)

                      const result = await apiUpload<DocumentItem>('/documents/uploads/', formData)
                      if (result.error) {
                        setDocumentMessage(result.error)
                      } else {
                        setDocumentMessage('Document uploaded successfully.')
                        setDocumentFile(null)
                        setDocumentTitle('')
                        setDocumentDescription('')
                        setDocumentFileType('LECTURE')
                      }

                      setDocumentLoading(false)
                    }}
                  >
                    <InputField label="Subject" value={documentSubjectId} onChange={setDocumentSubjectId} type="select" options={subjects.map((subject) => ({ label: `${subject.subject_code} - ${subject.subject_name}`, value: String(subject.id) }))} />
                    <InputField label="Title" value={documentTitle} onChange={setDocumentTitle} placeholder="Lesson 01" />
                    <InputField label="Description" value={documentDescription} onChange={setDocumentDescription} placeholder="Short description" textarea />
                    <InputField label="File type" value={documentFileType} onChange={setDocumentFileType} type="select" options={[
                      { label: 'Lecture', value: 'LECTURE' },
                      { label: 'Assignment', value: 'ASSIGNMENT' },
                      { label: 'Exam Paper', value: 'EXAM' },
                      { label: 'Reference', value: 'REFERENCE' },
                      { label: 'Other', value: 'OTHER' },
                    ]} />
                    <div>
                      <label className="mb-2 block text-sm font-medium text-white/75">File</label>
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt"
                        onChange={(event) => setDocumentFile(event.target.files?.[0] ?? null)}
                        className="block w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={documentLoading}
                      className="h-12 w-full rounded-xl bg-[linear-gradient(135deg,#3b82f6,#1d4ed8)] px-5 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {documentLoading ? 'Uploading...' : 'Upload document'}
                    </button>
                    {documentMessage ? <p className="text-sm text-white/70">{documentMessage}</p> : null}
                  </form>
                </Section>

                <Section title="Generate Quiz" description="Tạo quiz từ môn học hoặc chương cụ thể.">
                  <form
                    className="space-y-4 rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 p-4"
                    onSubmit={async (event) => {
                      event.preventDefault()
                      if (!quizSubjectCode) {
                        setQuizMessage('Chọn subject trước.')
                        return
                      }

                      setQuizLoading(true)
                      setQuizMessage('')

                      const result = await apiPost<QuizItem>('/chat/quizzes/generate/', {
                        subject_code: quizSubjectCode,
                        title: quizTitle,
                        description: quizDescription,
                        chapter: quizChapter,
                        num_questions: quizNumQuestions,
                      })

                      if (result.error) {
                        setQuizMessage(result.error)
                      } else {
                        setQuizMessage('Quiz generated successfully.')
                        setQuizTitle('')
                        setQuizDescription('')
                        setQuizChapter('')
                        setQuizNumQuestions('5')
                      }

                      setQuizLoading(false)
                    }}
                  >
                    <InputField label="Subject" value={quizSubjectCode} onChange={setQuizSubjectCode} type="select" options={subjects.map((subject) => ({ label: `${subject.subject_code} - ${subject.subject_name}`, value: subject.subject_code }))} />
                    <InputField label="Title" value={quizTitle} onChange={setQuizTitle} placeholder="Chapter 2 review" />
                    <InputField label="Description" value={quizDescription} onChange={setQuizDescription} placeholder="Short quiz description" textarea />
                    <InputField label="Chapter" value={quizChapter} onChange={setQuizChapter} placeholder="2" />
                    <InputField label="Questions" value={quizNumQuestions} onChange={setQuizNumQuestions} placeholder="5" />
                    <button
                      type="submit"
                      disabled={quizLoading}
                      className="h-12 w-full rounded-xl bg-[linear-gradient(135deg,#2563eb,#1e40af)] px-5 font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {quizLoading ? 'Generating...' : 'Generate quiz'}
                    </button>
                    {quizMessage ? <p className="text-sm text-white/70">{quizMessage}</p> : null}
                  </form>
                </Section>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Subjects" value={summary.subjects} />
              <MetricCard label="Documents" value={summary.documents} />
              <MetricCard label="Schedules" value={summary.schedules} />
              <MetricCard label="Quizzes" value={summary.quizzes} />
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Section title="My subjects" description="Môn học và mô tả từ backend.">
                <MiniList title="Subjects" items={filteredSubjects.map((subject) => `${subject.subject_code} - ${subject.subject_name}`)} />
              </Section>
              <Section title="Recent documents" description="Tài liệu upload gần nhất.">
                <MiniList title="Documents" items={filteredDocuments.map((document) => `${document.title} (${document.file_type})`)} />
              </Section>
              <Section title="Exam schedules" description="Lịch thi và phòng thi đã có.">
                <MiniList title="Schedules" items={filteredSchedules.map((schedule) => `${schedule.title} - ${schedule.exam_date}`)} />
              </Section>
              <Section title="Quiz overview" description="Quiz đã tạo từ backend.">
                <MiniList title="Quizzes" items={filteredQuizzes.map((quiz) => `${quiz.title} - ${quiz.question_count ?? 0} câu`)} />
              </Section>
            </div>

            <Section title="Sync status" description="Trạng thái gọi API">
              <ul className="grid gap-2 text-sm text-white/75 md:grid-cols-2">
                {notes.map((note) => (
                  <li key={note} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">{note}</li>
                ))}
              </ul>
            </Section>
          </div>

          <div className="space-y-6">
            <Section title="Quiz statistics" description="Số quiz đã tạo và trạng thái hiện tại.">
              <div className="flex items-center justify-between rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 px-4 py-5">
                <div>
                  <p className="text-sm text-white/55">Quizzes created</p>
                  <p className="mt-2 text-4xl font-black text-white">{summary.quizzes}</p>
                </div>
                <div className="rounded-2xl border border-sky-400/20 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-100">
                  Manage quizzes
                </div>
              </div>
            </Section>

            <Section title="Student Activity" description="Tóm tắt hoạt động gần đây trong lớp.">
              <div className="space-y-3">
                <ActivityRow title="Sinh viên A" value="4/5" meta="Câu tự luận" />
                <ActivityRow title="Sinh viên B" value="3/5" meta="Nộp bài" />
                <ActivityRow title="Sinh viên C" value="2/5" meta="Lịch sử chat" />
                <ActivityRow title="Sinh viên D" value="5/5" meta="Làm quiz" />
              </div>
            </Section>

            <Section title="Overview" description="Dữ liệu đang hiển thị từ backend.">
              <div className="grid gap-3">
                <CompactStat label="Subjects" value={String(summary.subjects)} />
                <CompactStat label="Documents" value={String(summary.documents)} />
                <CompactStat label="Schedules" value={String(summary.schedules)} />
                <CompactStat label="Quizzes" value={String(summary.quizzes)} />
              </div>
            </Section>

            <Section title="Live preview" description="Danh sách rút gọn để giữ khung nhìn gọn.">
              <div className="space-y-4">
                <MiniList title="My subjects" items={filteredSubjects.map((subject) => `${subject.subject_code} - ${subject.subject_name}`)} />
                <MiniList title="Recent documents" items={filteredDocuments.map((document) => `${document.title} (${document.file_type})`)} />
              </div>
            </Section>
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  textarea,
  type = 'text',
  options = [],
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  textarea?: boolean
  type?: 'text' | 'select'
  options?: Array<{ label: string; value: string }>
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-white/75">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
        />
      ) : type === 'select' ? (
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
        />
      )}
    </div>
  )
}

const teacherLinks = [
  { label: 'Overview', to: '/teacher', description: 'Tổng quan lớp học' },
  { label: 'Upload document', to: '/teacher#upload-document', description: 'Đăng tài liệu mới' },
  { label: 'Generate quiz', to: '/teacher#generate-quiz', description: 'Tạo quiz từ backend' },
  { label: 'Subjects', to: '/teacher#subjects', description: 'Môn học đang phụ trách' },
  { label: 'Schedules', to: '/teacher#schedules', description: 'Lịch thi và phòng thi' },
  { label: 'Quizzes', to: '/teacher#quizzes', description: 'Quiz đã tạo' },
]

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[1.35rem] border border-white/10 bg-white/5 p-4 shadow-[0_10px_40px_rgba(0,0,0,0.16)]">
      <p className="text-[11px] uppercase tracking-[0.3em] text-white/35">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-4 shadow-[0_14px_50px_rgba(0,0,0,0.14)]">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="text-sm text-white/55">{description}</p>
      </div>
      {children}
    </section>
  )
}

function CompactStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-[#09111f]/80 px-4 py-3">
      <span className="text-sm text-white/60">{label}</span>
      <span className="text-lg font-bold text-white">{value}</span>
    </div>
  )
}

function ActivityRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-[#09111f]/80 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/50">{meta}</p>
      </div>
      <span className="text-sm font-semibold text-sky-200">{value}</span>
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
        )) : <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-white/50">No data</div>}
      </div>
    </div>
  )
}
