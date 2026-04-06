import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { DashboardSidebar } from '../components/dashboard/DashboardSidebar'
import { DashboardShell } from '../components/dashboard/DashboardShell'
import { TeacherDashboardLayout } from '../components/dashboard/TeacherDashboardLayout'
import { ActivityRow, InputField, Section, teacherLinks } from '../components/teacher/TeacherDashboardParts'
import { SubjectMembershipForm, type SubjectMembershipRole } from '../components/subject/SubjectMembershipForm'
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

interface UserProfile {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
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
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [studentMembershipSubjectId, setStudentMembershipSubjectId] = useState('')
  const [studentMembershipEmail, setStudentMembershipEmail] = useState('')
  const [studentMembershipRole, setStudentMembershipRole] = useState<SubjectMembershipRole>('student')
  const [studentMembershipMessage, setStudentMembershipMessage] = useState('')
  const [studentMembershipLoading, setStudentMembershipLoading] = useState(false)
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
        apiGet<UserProfile>('/users/me/'),
      ])

      const [subjectsResult, documentsResult, schedulesResult, quizzesResult, meResult] = results
      const nextSubjects = subjectsResult.data && subjectsResult.data.length > 0 ? subjectsResult.data : fallbackSubjects

      setSubjects(nextSubjects)
      setDocuments(documentsResult.data ?? fallbackDocuments)
      setSchedules(schedulesResult.data ?? fallbackSchedules)
      setQuizzes(quizzesResult.data ?? fallbackQuizzes)
      setCurrentUser(meResult.data ?? null)
      setDocumentSubjectId((current) => current || String(nextSubjects[0]?.id ?? ''))
      setQuizSubjectCode((current) => current || nextSubjects[0]?.subject_code || '')

      setNotes([
        subjectsResult.error ? `Subjects: ${subjectsResult.error}` : 'Subjects loaded from backend',
        documentsResult.error ? `Documents: ${documentsResult.error}` : 'Documents loaded from backend',
        schedulesResult.error ? `Schedules: ${schedulesResult.error}` : 'Schedules loaded from backend',
        quizzesResult.error ? `Quizzes: ${quizzesResult.error}` : 'Quizzes loaded from backend',
        meResult.error ? `Profile: ${meResult.error}` : 'Profile loaded from backend',
      ])
    }

    load()
  }, [])

  const manageableSubjects = useMemo(() => {
    if (!currentUser?.id) {
      return subjects
    }

    const assignedSubjects = subjects.filter((subject) => subject.teachers?.includes(currentUser.id))
    return assignedSubjects.length > 0 ? assignedSubjects : subjects
  }, [currentUser, subjects])

  useEffect(() => {
    if (manageableSubjects.length === 0) {
      return
    }

    const hasSelectedSubject = manageableSubjects.some((subject) => String(subject.id) === studentMembershipSubjectId)
    if (!studentMembershipSubjectId || !hasSelectedSubject) {
      setStudentMembershipSubjectId(String(manageableSubjects[0].id))
    }
  }, [manageableSubjects, studentMembershipSubjectId])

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

  const summary = useMemo(
    () => ({
      subjects: subjects.length,
      documents: documents.length,
      schedules: schedules.length,
      quizzes: quizzes.length,
    }),
    [subjects, documents, schedules, quizzes]
  )

  async function handleStudentMembershipSubmit() {
    if (!studentMembershipSubjectId) {
      setStudentMembershipMessage('Chọn subject trước.')
      return
    }

    if (!studentMembershipEmail.trim()) {
      setStudentMembershipMessage('Nhập email sinh viên trước.')
      return
    }

    setStudentMembershipLoading(true)
    setStudentMembershipMessage('')

    const result = await apiPost<{ message?: string }>(`/subjects/manage/${studentMembershipSubjectId}/add-user/`, {
      email: studentMembershipEmail,
      role: studentMembershipRole,
    })

    if (result.error || !result.data) {
      setStudentMembershipMessage(result.error ?? 'Không thể thêm sinh viên vào môn học.')
    } else {
      setStudentMembershipMessage(result.data.message ?? 'Thêm sinh viên thành công.')
    }

    setStudentMembershipLoading(false)
  }

  return (
    <DashboardShell
      title="Teacher Workspace"
      subtitle="Tập trung vào tài liệu, quiz và môn học trong một layout role-based gọn hơn."
    >
      <div className="grid h-full min-h-0 gap-6 xl:grid-cols-[320px_1fr]">
        <DashboardSidebar
          title="Teacher Console"
          description="Tập trung vào tài liệu, quiz, môn học và hoạt động sinh viên."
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
          footer={<div className="text-sm text-white/65">Backend support: document upload and quiz generation.</div>}
        />

        <TeacherDashboardLayout
          quickActions={
            <div className="flex flex-wrap gap-2 text-xs text-white/70">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Upload tài liệu</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Generate quiz</span>
            </div>
          }
          statusPanel={
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-white/60">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{summary.subjects} subjects</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{summary.documents} documents</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">{summary.quizzes} quizzes</span>
            </div>
          }
          leftPanel={
            <div className="space-y-6">
              <Section title="Subject members" description="Thêm sinh viên vào môn bạn đang phụ trách.">
                <SubjectMembershipForm
                  title="Add student"
                  description="Teacher chỉ có thể thêm student vào các môn được gán cho mình."
                  subjects={manageableSubjects}
                  selectedSubjectId={studentMembershipSubjectId}
                  onSubjectChange={setStudentMembershipSubjectId}
                  email={studentMembershipEmail}
                  onEmailChange={setStudentMembershipEmail}
                  role={studentMembershipRole}
                  onRoleChange={setStudentMembershipRole}
                  roleOptions={[{ label: 'Student', value: 'student' }]}
                  submitLabel="Add student to subject"
                  loading={studentMembershipLoading}
                  message={studentMembershipMessage}
                  helperText="Nhập email sinh viên có sẵn trong hệ thống để thêm vào môn học."
                  onSubmit={handleStudentMembershipSubmit}
                />
              </Section>

              <Section title="Documents" description="Upload và quản lý file theo môn học.">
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

                <div className="space-y-3">
                  {filteredDocuments.map((document) => (
                    <div key={document.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-sm font-medium text-white">{document.title}</p>
                      <p className="mt-1 text-xs text-white/50">{document.file_type} · {new Date(document.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                  {filteredDocuments.length === 0 ? <p className="text-sm text-white/50">No documents match the current search.</p> : null}
                </div>
              </Section>

              <Section title="Quiz management" description="Tạo quiz và xem quiz hiện có.">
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

                <div className="space-y-3">
                  {filteredQuizzes.map((quiz) => (
                    <div key={quiz.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-sm font-medium text-white">{quiz.title}</p>
                      <p className="mt-1 text-xs text-white/50">{quiz.question_count ?? 0} questions</p>
                    </div>
                  ))}
                  {filteredQuizzes.length === 0 ? <p className="text-sm text-white/50">No quizzes match the current search.</p> : null}
                </div>
              </Section>
            </div>
          }
          rightPanel={
            <div className="space-y-6">
              <Section title="Subjects" description="Môn đang dạy và số sinh viên.">
                <div className="space-y-3">
                  {filteredSubjects.map((subject) => (
                    <div key={subject.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <Link to={`/subjects/${subject.id}`} className="text-sm font-medium text-white hover:underline">
                        {subject.subject_code} - {subject.subject_name}
                      </Link>
                      <p className="mt-1 text-xs text-white/50">{subject.description}</p>
                    </div>
                  ))}
                  {filteredSubjects.length === 0 ? <p className="text-sm text-white/50">No subjects match the current search.</p> : null}
                </div>
              </Section>

              <Section title="Students activity" description="Tóm tắt hoạt động gần đây trong lớp.">
                <div className="space-y-3">
                  <ActivityRow title="Student A" value="4/5" meta="Câu tự luận" />
                  <ActivityRow title="Student B" value="3/5" meta="Nộp bài" />
                  <ActivityRow title="Student C" value="2/5" meta="Chat mới" />
                  <ActivityRow title="Student D" value="5/5" meta="Làm quiz" />
                </div>
              </Section>

              <Section title="Exam schedules" description="Lịch thi đang có trong hệ thống.">
                <div className="space-y-3">
                  {filteredSchedules.map((schedule) => (
                    <div key={schedule.id} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                      <p className="text-sm font-medium text-white">{schedule.title}</p>
                      <p className="mt-1 text-xs text-white/50">{schedule.exam_type} · {schedule.exam_date} · {schedule.room}</p>
                    </div>
                  ))}
                  {filteredSchedules.length === 0 ? <p className="text-sm text-white/50">No schedules match the current search.</p> : null}
                </div>
              </Section>

              <Section title="Sync status" description="Trạng thái gọi API">
                <ul className="space-y-2 text-sm text-white/75">
                  {notes.map((note) => (
                    <li key={note} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">{note}</li>
                  ))}
                </ul>
              </Section>
            </div>
          }
        />
      </div>
    </DashboardShell>
  )
}
