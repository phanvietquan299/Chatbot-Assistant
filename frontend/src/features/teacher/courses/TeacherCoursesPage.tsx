import { useState, useEffect, useCallback } from 'react'
import { BookOpen, FileText, Zap, Users, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { getMySubjects, getStudentTracking } from '../../../services/teacherService'
import type { TeacherSubjectItem } from '../../../services/teacherService'
import { getDocuments, getTeacherQuizzes } from '../../../services/adminService'

const ITEMS_PER_PAGE = 5

export function TeacherCoursesPage() {
  const [courses, setCourses] = useState<TeacherSubjectItem[]>([])
  const [selectedCourse, setSelectedCourse] = useState<TeacherSubjectItem | null>(null)
  const [documents, setDocuments] = useState<any[]>([])
  const [quizzes, setQuizzes] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [documentsPage, setDocumentsPage] = useState(1)
  const [studentsPage, setStudentsPage] = useState(1)
  
  // Search states
  const [documentSearch, setDocumentSearch] = useState('')
  const [quizSearch, setQuizSearch] = useState('')
  const [studentSearch, setStudentSearch] = useState('')

  const loadCourses = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMySubjects()
      setCourses(res.data ?? [])
    } catch (error) {
      console.error('Error loading courses:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCourses()
  }, [loadCourses])

  const handleSelectCourse = async (course: TeacherSubjectItem) => {
    setSelectedCourse(course)
    setDocumentsPage(1)
    setStudentsPage(1)
    setDocumentSearch('')
    setQuizSearch('')
    setStudentSearch('')
    try {
      const [docsRes, quizzesRes, studentsRes] = await Promise.all([
        getDocuments(String(course.id)),
        getTeacherQuizzes(course.id),
        getStudentTracking(course.id),
      ])

      setDocuments(docsRes.data ?? [])
      setQuizzes(quizzesRes.data ?? [])
      setStudents(studentsRes.data ?? [])
    } catch (error) {
      console.error('Error loading course data:', error)
    }
  }

  // Filter functions
  const filteredDocuments = documents.filter((doc) =>
    doc.title?.toLowerCase().includes(documentSearch.toLowerCase()) ||
    doc.file_type?.toLowerCase().includes(documentSearch.toLowerCase())
  )

  const filteredQuizzes = quizzes.filter((quiz) =>
    quiz.title?.toLowerCase().includes(quizSearch.toLowerCase())
  )

  const filteredStudents = students.filter((student) =>
    student.student_name?.toLowerCase().includes(studentSearch.toLowerCase()) ||
    student.student_email?.toLowerCase().includes(studentSearch.toLowerCase())
  )

  // Pagination helpers
  const paginatedDocuments = filteredDocuments.slice((documentsPage - 1) * ITEMS_PER_PAGE, documentsPage * ITEMS_PER_PAGE)
  const documentsTotalPages = Math.ceil(filteredDocuments.length / ITEMS_PER_PAGE)
  const paginatedStudents = filteredStudents.slice((studentsPage - 1) * ITEMS_PER_PAGE, studentsPage * ITEMS_PER_PAGE)
  const studentsTotalPages = Math.ceil(filteredStudents.length / ITEMS_PER_PAGE)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="mb-2 text-2xl font-bold text-white">My Courses</h1>
          <p className="text-sm text-noir-muted">Select a course from the dropdown to view and manage its details</p>
        </div>
        
        {/* Course Selection */}
        <div>
          <label className="block text-sm font-medium text-white mb-2">Select Course:</label>
          <select
            value={selectedCourse?.id ?? ''}
            onChange={(e) => {
              const courseId = e.target.value
              if (courseId) {
                const course = courses.find((c) => String(c.id) === courseId)
                if (course) {
                  handleSelectCourse(course)
                }
              } else {
                setSelectedCourse(null)
                setDocuments([])
                setStudents([])
                setQuizzes([])
              }
            }}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-white transition"
          >
            <option value="">-- Choose a course --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.subject_name} ({course.subject_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Course Count Info */}
      {!selectedCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 text-center">
          <p className="text-noir-muted">
            {courses.length === 0 ? 'No courses assigned' : `${courses.length} course(s) assigned - Select one from the dropdown above`}
          </p>
        </div>
      )}

      {/* Selected Course Details */}
      {selectedCourse && (
        <div className="space-y-6">
          {/* Header */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedCourse.subject_name}</h2>
                <p className="mt-2 text-sm text-noir-muted">{selectedCourse.subject_code}</p>
              </div>
            </div>
          </div>

          {/* Course Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
              <p className="text-sm text-noir-muted">Students</p>
              <p className="mt-2 text-3xl font-bold text-white">{students.length}</p>
            </div>
            <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
              <p className="text-sm text-noir-muted">Documents</p>
              <p className="mt-2 text-3xl font-bold text-white">{documents.length}</p>
            </div>
            <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
              <p className="text-sm text-noir-muted">Quizzes</p>
              <p className="mt-2 text-3xl font-bold text-white">{quizzes.length}</p>
            </div>
            <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
              <p className="text-sm text-noir-muted">Credits</p>
              <p className="mt-2 text-3xl font-bold text-white">{selectedCourse.credits ?? 'N/A'}</p>
            </div>
          </div>

          {/* Documents Section */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <FileText className="h-5 w-5" />
              Documents ({filteredDocuments.length})
            </h3>
            
            {/* Search Bar */}
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" />
              <input
                type="text"
                placeholder="Search documents..."
                value={documentSearch}
                onChange={(e) => {
                  setDocumentSearch(e.target.value)
                  setDocumentsPage(1)
                }}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 pl-10 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div className="space-y-2">
              {paginatedDocuments.length > 0 ? (
                paginatedDocuments.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div>
                      <p className="font-medium text-white">{doc.title}</p>
                      <p className="text-xs text-noir-muted">{doc.file_type || 'Document'}</p>
                    </div>
                    <p className="text-xs text-noir-muted">
                      {doc.created_at ? new Date(doc.created_at).toLocaleDateString('vi-VN') : 'N/A'}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-noir-muted">
                  {documentSearch ? 'No documents match your search' : 'No documents uploaded'}
                </p>
              )}
            </div>
            
            {/* Documents Pagination */}
            {documentsTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-noir-border pt-4">
                <p className="text-xs text-noir-muted">
                  Page {documentsPage} of {documentsTotalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setDocumentsPage(Math.max(1, documentsPage - 1))}
                    disabled={documentsPage === 1}
                    className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDocumentsPage(Math.min(documentsTotalPages, documentsPage + 1))}
                    disabled={documentsPage === documentsTotalPages}
                    className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition text-xs"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quizzes Section */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <Zap className="h-5 w-5" />
              Quizzes ({filteredQuizzes.length})
            </h3>

            {/* Search Bar */}
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" />
              <input
                type="text"
                placeholder="Search quizzes..."
                value={quizSearch}
                onChange={(e) => setQuizSearch(e.target.value)}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 pl-10 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div className="space-y-2">
              {filteredQuizzes.length > 0 ? (
                filteredQuizzes.map((quiz, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div>
                      <p className="font-medium text-white">{quiz.title}</p>
                      <p className="text-xs text-noir-muted">{quiz.question_count ?? 0} questions</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-noir-muted">
                  {quizSearch ? 'No quizzes match your search' : 'No quizzes created'}
                </p>
              )}
            </div>
          </div>

          {/* Students Section */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <Users className="h-5 w-5" />
              Students ({filteredStudents.length})
            </h3>

            {/* Search Bar */}
            <div className="mb-4 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" />
              <input
                type="text"
                placeholder="Search students by name or email..."
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value)
                  setStudentsPage(1)
                }}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 pl-10 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            <div className="space-y-2">
              {paginatedStudents.length > 0 ? (
                paginatedStudents.map((student, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div className="flex-1">
                      <p className="font-medium text-white">{student.student_name}</p>
                      <p className="text-xs text-noir-muted">{student.student_email}</p>
                    </div>
                    {student.grade && (
                      <span className="inline-flex rounded-full bg-green-500/20 px-2 py-1 text-xs font-medium text-green-300 mr-3">
                        {student.grade}
                      </span>
                    )}
                    <p className="text-xs text-noir-muted">
                      {student.enrolled_date ? new Date(student.enrolled_date).toLocaleDateString('vi-VN') : 'N/A'}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-noir-muted">
                  {studentSearch ? 'No students match your search' : 'No students enrolled'}
                </p>
              )}
            </div>

            {/* Students Pagination */}
            {studentsTotalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-noir-border pt-4">
                <p className="text-xs text-noir-muted">
                  Page {studentsPage} of {studentsTotalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setStudentsPage(Math.max(1, studentsPage - 1))}
                    disabled={studentsPage === 1}
                    className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setStudentsPage(Math.min(studentsTotalPages, studentsPage + 1))}
                    disabled={studentsPage === studentsTotalPages}
                    className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition text-xs"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
