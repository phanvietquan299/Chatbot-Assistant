import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, FileText, Zap, Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { getAllSubjects, getDocuments, getTeacherQuizzes, getStudentTracking } from '../../../services/adminService'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'
import type { SubjectItem } from '../../../services/adminService'

const ITEMS_PER_PAGE = 5

export function AdminCoursesPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<SubjectItem[]>([])
  const [selectedCourse, setSelectedCourse] = useState<SubjectItem | null>(null)
  const [documents, setDocuments] = useState<any[]>([])
  const [quizzes, setQuizzes] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [yearFilter, setYearFilter] = useState<string>('ALL')
  const [documentsPage, setDocumentsPage] = useState(1)
  const [studentsPage, setStudentsPage] = useState(1)

  const loadCourses = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAllSubjects({ limit: 1000 })
      setCourses(res.data ?? [])
    } catch (error) {
      console.error('Error loading courses:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCourses()
    
    // Listen for course creation/import events
    const unsubscribeCourseCreated = appEvents.on(EVENTS.COURSE_CREATED, () => {
      console.log('Course created event received, reloading courses...')
      loadCourses()
    })
    
    const unsubscribeCourseImported = appEvents.on(EVENTS.COURSE_IMPORTED, () => {
      console.log('Courses imported event received, reloading courses...')
      loadCourses()
    })
    
    // Reload courses when tab becomes visible (user returns from another tab)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadCourses()
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      unsubscribeCourseCreated()
      unsubscribeCourseImported()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [loadCourses])

  const handleSelectCourse = async (course: SubjectItem) => {
    setSelectedCourse(course)
    setDocumentsPage(1)
    setStudentsPage(1)
    try {
      const [docsRes, quizzesRes, studentsRes] = await Promise.all([
        getDocuments(String(course.id)),
        getTeacherQuizzes(String(course.id)),
        getStudentTracking(String(course.id)),
      ])

      setDocuments(docsRes.data ?? [])
      setQuizzes(quizzesRes.data ?? [])
      setStudents(studentsRes.data ?? [])
    } catch (error) {
      console.error('Error loading course data:', error)
    }
  }

  // Get unique years from courses
  const availableYears = Array.from(
    new Set(courses.map((c) => c.school_year).filter(Boolean))
  ).sort()

  // Filter courses by year
  const filteredCourses = yearFilter === 'ALL' 
    ? courses 
    : courses.filter((c) => c.school_year === yearFilter)

  // Pagination helpers
  const paginatedDocuments = documents.slice((documentsPage - 1) * ITEMS_PER_PAGE, documentsPage * ITEMS_PER_PAGE)
  const documentsTotalPages = Math.ceil(documents.length / ITEMS_PER_PAGE)
  const paginatedStudents = students.slice((studentsPage - 1) * ITEMS_PER_PAGE, studentsPage * ITEMS_PER_PAGE)
  const studentsTotalPages = Math.ceil(students.length / ITEMS_PER_PAGE)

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
      {/* Header with Filters */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="mb-2 text-2xl font-bold text-white">Course Management</h1>
          <p className="text-sm text-noir-muted">Select a course from the dropdown to view and manage its details</p>
        </div>
        
        {/* Course Selection and Year Filter */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <div className="flex-1">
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
              {filteredCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.subject_name} ({course.subject_code})
                </option>
              ))}
            </select>
          </div>
          
          {availableYears.length > 0 && (
            <div className="flex-0">
              <label className="block text-sm font-medium text-white mb-2">Filter by Year:</label>
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value)
                  setSelectedCourse(null)
                  setDocuments([])
                  setStudents([])
                  setQuizzes([])
                }}
                className="rounded-lg border border-noir-border bg-noir-sidebar px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white transition min-w-[180px]"
              >
                <option value="ALL">All Years</option>
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Course Count Info */}
      {!selectedCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 text-center">
          <p className="text-noir-muted">
            {filteredCourses.length === 0 ? 'No courses available' : `${filteredCourses.length} course(s) available - Select one from the dropdown above`}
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
              <button
                onClick={() => navigate(`/admin/courses/${selectedCourse.id}`)}
                className="rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
              >
                Manage Course
              </button>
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

          {/* Documents Tab */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <FileText className="h-5 w-5" />
              Documents ({documents.length})
            </h3>
            <div className="space-y-2">
              {paginatedDocuments.length > 0 ? (
                paginatedDocuments.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div>
                      <p className="font-medium text-white">{doc.title}</p>
                      <p className="text-xs text-noir-muted">{doc.file_type}</p>
                    </div>
                    <p className="text-xs text-noir-muted">
                      {new Date(doc.created_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-noir-muted">No documents uploaded</p>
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

          {/* Quizzes Tab */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <Zap className="h-5 w-5" />
              Quizzes ({quizzes.length})
            </h3>
            <div className="space-y-2">
              {quizzes.length > 0 ? (
                quizzes.map((quiz, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div>
                      <p className="font-medium text-white">{quiz.title}</p>
                      <p className="text-xs text-noir-muted">{quiz.question_count ?? 0} questions</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-noir-muted">No quizzes created</p>
              )}
            </div>
          </div>

          {/* Students Tab */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <Users className="h-5 w-5" />
              Students ({students.length})
            </h3>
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
                <p className="text-sm text-noir-muted">No students enrolled</p>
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

      {/* No Course Selected */}
      {!selectedCourse && courses.length > 0 && (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-8 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-noir-muted" />
          <p className="mt-3 text-sm text-noir-muted">Select a course to view its details</p>
        </div>
      )}
    </div>
  )
}
