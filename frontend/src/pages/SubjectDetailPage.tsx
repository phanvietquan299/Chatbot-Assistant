import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/dashboardApi'
import { API_BASE_URL, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../lib/auth'
import { UploadDocument } from '../components/subject/UploadDocument'

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
  description?: string | null
  credits?: number
  active_students_count?: number
  teachers?: number[]
}

interface UserItem {
  id: number
  email: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  full_name: string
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
  subject: number
  title: string
  file_type: string
  file?: string | null
  created_at: string
}

export function SubjectDetailPage() {
  const params = useParams()
  const subjectId = Number(params.subjectId)
  const role = getAuthRole()
  const canManage = role === 'ADMIN' || role === 'TEACHER'
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [users, setUsers] = useState<UserItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [message, setMessage] = useState('')
  const [teacherEmail, setTeacherEmail] = useState('')
  const [studentModalOpen, setStudentModalOpen] = useState(false)
  const [studentIdToAdd, setStudentIdToAdd] = useState('')
  const [loading, setLoading] = useState(false)
  const [teacherLoading, setTeacherLoading] = useState(false)
  const [studentLoading, setStudentLoading] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const [subjectsResult, usersResult, enrollmentsResult, documentsResult] = await Promise.all([
        apiGet<SubjectItem[]>('/subjects/manage/'),
        apiGet<UserItem[]>('/users/manage/'),
        apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
        apiGet<DocumentItem[]>('/documents/uploads/'),
      ])

      setSubjects(subjectsResult.data ?? [])
      setUsers(usersResult.data ?? [])
      setEnrollments(enrollmentsResult.data ?? [])
      setDocuments(documentsResult.data ?? [])
      setMessage(subjectsResult.error || usersResult.error || enrollmentsResult.error || '')
      setLoading(false)
    }

    void load()
  }, [])

  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  if (Number.isNaN(subjectId)) {
    return <Navigate to={resolvePostAuthRoute(role)} replace />
  }

  const subject = subjects.find((item) => item.id === subjectId) ?? null
  const teacherIds = subject?.teachers ?? []
  const teacherUsers = teacherIds.map((teacherId) => users.find((user) => user.id === teacherId)).filter(Boolean) as UserItem[]
  const studentEnrollments = enrollments.filter((enrollment) => enrollment.subject === subjectId)
  const studentUsers = studentEnrollments
    .map((enrollment) => ({ enrollment, user: users.find((candidate) => candidate.id === enrollment.student) }))
    .filter((entry) => entry.user) as Array<{ enrollment: EnrollmentItem; user: UserItem }>

  const teacherOptions = users.filter((user) => user.role === 'TEACHER')
  const studentOptions = users.filter((user) => user.role === 'STUDENT')
  const subjectDocuments = documents.filter((document) => document.subject === subjectId)

  async function refreshAll() {
    const [subjectsResult, usersResult, enrollmentsResult, documentsResult] = await Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<UserItem[]>('/users/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<DocumentItem[]>('/documents/uploads/'),
    ])

    setSubjects(subjectsResult.data ?? [])
    setUsers(usersResult.data ?? [])
    setEnrollments(enrollmentsResult.data ?? [])
    setDocuments(documentsResult.data ?? [])
  }

  async function handleAddStudent() {
    if (!studentIdToAdd) {
      setMessage('Select a student first.')
      return
    }

    const selectedStudent = users.find((user) => user.id === Number(studentIdToAdd) && user.role === 'STUDENT')
    if (!selectedStudent || !subject) {
      setMessage('Student not found or subject missing.')
      return
    }

    setStudentLoading(true)
    setMessage('')

    const result = await apiPost<{ message?: string }>(`/subjects/manage/${subject.id}/add-user/`, {
      email: selectedStudent.email,
      role: 'student',
    })

    if (result.error || !result.data) {
      setMessage(result.error ?? 'Unable to add student.')
    } else {
      setMessage(result.data.message ?? 'Student added successfully.')
      setStudentIdToAdd('')
      setStudentModalOpen(false)
      await refreshAll()
    }

    setStudentLoading(false)
  }

  async function handleChangeTeacher() {
    if (!teacherEmail.trim()) {
      setMessage('Enter a teacher email first.')
      return
    }

    const selectedTeacher = users.find((user) => user.email.toLowerCase() === teacherEmail.trim().toLowerCase() && user.role === 'TEACHER')
    if (!selectedTeacher || !subject) {
      setMessage('Teacher not found or subject missing.')
      return
    }

    setTeacherLoading(true)
    setMessage('')

    const result = await apiPatch<SubjectItem>(`/subjects/manage/${subject.id}/`, {
      teachers: [selectedTeacher.id],
    })

    if (result.error || !result.data) {
      setMessage(result.error ?? 'Unable to change teacher.')
    } else {
      setMessage('Teacher updated successfully.')
      setTeacherEmail('')
      await refreshAll()
    }

    setTeacherLoading(false)
  }

  async function handleRemoveStudent(enrollmentId: number) {
    const confirmed = window.confirm('Remove this student from the subject?')
    if (!confirmed) {
      return
    }

    const result = await apiDelete<null>(`/subjects/enrollments/${enrollmentId}/`)
    if (result.error) {
      setMessage(result.error)
      return
    }

    await refreshAll()
    setMessage('Student removed from subject.')
  }

  async function handleUpload(file: File) {
    if (!subject) {
      throw new Error('Subject not found.')
    }

    const formData = new FormData()
    formData.append('subject', String(subject.id))
    formData.append('title', file.name.replace(/\.[^.]+$/, ''))
    formData.append('description', `Uploaded for ${subject.subject_code}`)
    formData.append('file_type', 'REFERENCE')
    formData.append('file', file)

    const result = await fetch(`${API_BASE_URL}/api/upload-document`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken') ?? ''}`,
      },
      body: formData,
    })

    if (!result.ok) {
      const data = await result.json().catch(() => null)
      throw new Error(data?.error || data?.detail || `Request failed: ${result.status}`)
    }

    await refreshAll()
    setMessage('Document uploaded successfully.')
  }

  async function handleDeleteDocument(documentId: number) {
    const confirmed = window.confirm('Delete this document?')
    if (!confirmed) {
      return
    }

    const response = await fetch(`${API_BASE_URL}/documents/uploads/${documentId}/`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${localStorage.getItem('authToken') ?? ''}`,
      },
    })

    if (!response.ok) {
      const data = await response.json().catch(() => null)
      throw new Error(data?.error || data?.detail || `Request failed: ${response.status}`)
    }

    await refreshAll()
    setMessage('Document deleted.')
  }

  return (
    <div className="h-full min-h-0 overflow-auto rounded-[1.7rem] border border-slate-200 bg-[#f6f8fd] p-5 text-slate-900 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.34em] text-blue-700/80">Subject detail</p>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                {subject ? `${subject.subject_code} - ${subject.subject_name}` : 'Subject not found'}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">
                {subject?.description || 'Manage teacher assignment and student membership from here.'}
              </p>
            </div>

            <Link
              to={resolvePostAuthRoute(role)}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Back to dashboard
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-600">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Credits: {subject?.credits ?? '-'}</span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Students: {subject?.active_students_count ?? 0}</span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1">Teachers: {teacherUsers.length}</span>
          </div>

          {message ? <p className="mt-4 text-sm text-slate-500">{message}</p> : null}
          {loading ? <p className="mt-2 text-sm text-slate-500">Loading subject detail...</p> : null}
        </div>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-blue-700/80">Teacher</p>
                <h2 className="mt-2 text-lg font-bold text-slate-950">Current teacher</h2>
              </div>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500">1 main teacher</span>
            </div>

            <div className="mt-4 space-y-3">
              {teacherUsers.length > 0 ? (
                teacherUsers.map((teacher) => (
                  <div key={teacher.id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-sm font-semibold text-slate-900">{teacher.full_name || teacher.email}</p>
                    <p className="mt-1 text-xs text-slate-500">{teacher.email}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No teacher assigned yet.</p>
              )}
            </div>

            {canManage ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Change teacher</span>
                  <select
                    value={teacherEmail}
                    onChange={(event) => setTeacherEmail(event.target.value)}
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-slate-300"
                  >
                    <option value="">Select teacher</option>
                    {teacherOptions.map((teacher) => (
                      <option key={teacher.id} value={teacher.email}>
                        {teacher.full_name || teacher.email}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    void handleChangeTeacher()
                  }}
                  disabled={teacherLoading}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {teacherLoading ? 'Updating...' : 'Change teacher'}
                </button>
              </div>
            ) : null}
          </div>

          <div className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-blue-700/80">Students</p>
                <h2 className="mt-2 text-lg font-bold text-slate-950">Student list</h2>
              </div>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500">{studentUsers.length}</span>
            </div>

            {canManage ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(true)}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  Add Student
                </button>
              </div>
            ) : null}

            <div className="mt-5 space-y-3">
              {studentUsers.map(({ enrollment, user }) => (
                <div key={enrollment.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.full_name || user.email}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {user.email} · {enrollment.status}
                    </p>
                  </div>
                  {canManage ? (
                    <button
                      type="button"
                      onClick={() => {
                        void handleRemoveStudent(enrollment.id)
                      }}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      Remove student
                    </button>
                  ) : null}
                </div>
              ))}
              {studentUsers.length === 0 ? <p className="text-sm text-slate-500">No students enrolled yet.</p> : null}
            </div>
          </div>
        </section>

        <section className="rounded-[1.7rem] border border-slate-200 bg-white p-5 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-6">
          <UploadDocument canManage={canManage} subjectLabel={subject?.subject_name ?? 'this subject'} onUpload={handleUpload} />

          <div className="mt-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-blue-700/80">Documents</p>
              <h2 className="mt-2 text-lg font-bold text-slate-950">File list</h2>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-500">{subjectDocuments.length}</span>
          </div>

          <div className="mt-4 space-y-3">
            {subjectDocuments.map((document) => (
              <div key={document.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{document.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {document.file_type} · {new Date(document.created_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {document.file ? (
                    <a href={document.file.startsWith('http') ? document.file : `${API_BASE_URL}${document.file}`} target="_blank" rel="noreferrer" className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100">
                      Open
                    </a>
                  ) : null}
                  {canManage ? (
                    <button
                      type="button"
                      onClick={() => {
                        void handleDeleteDocument(document.id)
                      }}
                      className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
            ))}

            {subjectDocuments.length === 0 ? <p className="text-sm text-slate-500">No documents uploaded for this subject yet.</p> : null}
          </div>
        </section>
      </div>

      {studentModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Students</p>
                <h2 className="mt-2 text-xl font-bold text-slate-950">Add Student</h2>
                <p className="mt-1 text-sm text-slate-500">Choose a student account and add it to this subject.</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStudentModalOpen(false)
                  setStudentIdToAdd('')
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Student</span>
                <select
                  value={studentIdToAdd}
                  onChange={(event) => setStudentIdToAdd(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-slate-300"
                >
                  <option value="">Select student</option>
                  {studentOptions.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.full_name || student.email}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStudentModalOpen(false)
                    setStudentIdToAdd('')
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleAddStudent()
                  }}
                  disabled={studentLoading}
                  className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {studentLoading ? 'Adding...' : 'Add Student'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
