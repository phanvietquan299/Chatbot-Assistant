import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { apiGet, apiPost, apiUpload } from '../lib/dashboardApi'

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
      subtitle="Theo dõi môn học, tài liệu, lịch thi và quiz do backend trả về."
      accent="from-sky-500/20 via-cyan-500/10 to-transparent"
    >
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Teacher Console"
          description="Upload tài liệu, tạo quiz và lọc nhanh dữ liệu theo môn học."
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
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/65">
              Supported backend actions: document upload and quiz generation.
            </div>
          }
        />

        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <MetricCard label="Subjects" value={summary.subjects} />
            <MetricCard label="Documents" value={summary.documents} />
            <MetricCard label="Schedules" value={summary.schedules} />
            <MetricCard label="Quizzes" value={summary.quizzes} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Upload document" description="POST /documents/uploads/">
              <form
                className="space-y-4 rounded-2xl border border-white/10 bg-black/30 p-4"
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
                    className="block w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-black"
                  />
                </div>
                <button
                  type="submit"
                  disabled={documentLoading}
                  className="h-12 w-full rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {documentLoading ? 'Uploading...' : 'Upload document'}
                </button>
                {documentMessage ? <p className="text-sm text-white/70">{documentMessage}</p> : null}
              </form>
            </Section>

            <Section title="Generate quiz" description="POST /chat/quizzes/generate/">
              <form
                className="space-y-4 rounded-2xl border border-white/10 bg-black/30 p-4"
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
                  className="h-12 w-full rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {quizLoading ? 'Generating...' : 'Generate quiz'}
                </button>
                {quizMessage ? <p className="text-sm text-white/70">{quizMessage}</p> : null}
              </form>
            </Section>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="My subjects" description="Subjects fetch từ /subjects/manage/">
              <List items={filteredSubjects.map((subject) => `${subject.subject_code} - ${subject.subject_name}`)} />
            </Section>
            <Section title="Recent documents" description="Documents fetch từ /documents/uploads/">
              <List items={filteredDocuments.map((document) => `${document.title} (${document.file_type})`)} />
            </Section>
            <Section title="Exam schedules" description="Lịch thi theo môn">
              <List items={filteredSchedules.map((schedule) => `${schedule.title} - ${schedule.exam_date}`)} />
            </Section>
            <Section title="Quiz overview" description="Danh sách quiz hiện có">
              <List items={filteredQuizzes.map((quiz) => `${quiz.title} - ${quiz.question_count ?? 0} câu`)} />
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
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <p className="text-xs uppercase tracking-[0.3em] text-white/40">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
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

function List({ items }: { items: string[] }) {
  return (
    <div className="space-y-2 text-sm text-white/80">
      {items.length > 0 ? items.map((item) => (
        <div key={item} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">{item}</div>
      )) : <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-white/50">No data</div>}
    </div>
  )
}
