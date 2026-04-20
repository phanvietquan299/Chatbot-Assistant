import { useState, useEffect } from 'react'
import { Zap, Trash2, Users, ChevronLeft, BarChart3 } from 'lucide-react'
import { getAllSubjects, getTeacherQuizzes, getQuizAttempts } from '../../../services/adminService'
import type { SubjectItem } from '../../../services/adminService'

export function AdminQuizzesPage() {
  const [courses, setCourses] = useState<SubjectItem[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null)
  const [quizzes, setQuizzes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedQuiz, setSelectedQuiz] = useState<any | null>(null)
  const [quizAttempts, setQuizAttempts] = useState<Record<number, any[]>>({})
  const [loadingAttempts, setLoadingAttempts] = useState<number | null>(null)

  useEffect(() => {
    async function loadCourses() {
      setLoading(true)
      try {
        const res = await getAllSubjects({ limit: 1000 })
        setCourses(res.data ?? [])
      } catch (error) {
        console.error('Error loading courses:', error)
      } finally {
        setLoading(false)
      }
    }

    loadCourses()
  }, [])

  useEffect(() => {
    if (!selectedQuiz) {
      return
    }

    const refreshAttempts = () => {
      setLoadingAttempts(selectedQuiz.id)
      void getQuizAttempts(selectedQuiz.id)
        .then((result) => {
          setQuizAttempts((current) => ({
            ...current,
            [selectedQuiz.id]: result.data ?? [],
          }))
        })
        .catch((error) => {
          console.error('Error refreshing quiz attempts:', error)
        })
        .finally(() => {
          setLoadingAttempts(null)
        })
    }

    refreshAttempts()
    const intervalId = window.setInterval(refreshAttempts, 5000)
    const handleFocus = () => refreshAttempts()
    window.addEventListener('focus', handleFocus)

    return () => {
      window.clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
    }
  }, [selectedQuiz])

  const handleSelectCourse = async (courseId: number) => {
    try {
      const res = await getTeacherQuizzes(String(courseId))
      setQuizzes(res.data ?? [])
      setSelectedQuiz(null)
    } catch (error) {
      console.error('Error loading quizzes:', error)
    }
  }

  const handleSelectQuiz = async (quiz: any) => {
    if (selectedQuiz?.id === quiz.id) {
      setSelectedQuiz(null)
      return
    }

    setLoadingAttempts(quiz.id)
    try {
      const result = await getQuizAttempts(quiz.id)
      setQuizAttempts((current) => ({
        ...current,
        [quiz.id]: result.data ?? [],
      }))
    } catch (error) {
      console.error('Error loading quiz attempts:', error)
    } finally {
      setLoadingAttempts(null)
    }

    setSelectedQuiz(quiz)
  }

  const selectedCourse = courses.find((c) => c.id === selectedCourseId)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Quiz Management</h1>
        <p className="mt-1 text-sm text-noir-muted">Select a course to view and manage its quizzes</p>
      </div>

      {/* Course Selection */}
      <div>
        <label className="block text-sm font-medium text-white mb-2">Select Course</label>
        <select
          value={selectedCourseId || ''}
          onChange={(e) => {
            const courseId = parseInt(e.target.value)
            setSelectedCourseId(courseId)
            setSelectedQuiz(null)
            handleSelectCourse(courseId)
          }}
          className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
        >
          <option value="">-- Choose a course --</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.subject_name} ({course.subject_code})
            </option>
          ))}
        </select>
      </div>

      {/* Course Info */}
      {selectedCourseId && (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
          <h2 className="font-semibold text-white">{courses.find((c) => c.id === selectedCourseId)?.subject_name}</h2>
          <p className="text-xs text-noir-muted">{courses.find((c) => c.id === selectedCourseId)?.subject_code}</p>
        </div>
      )}

      {/* Quiz Detail View */}
      {selectedQuiz ? (
        <div className="space-y-6">
          {/* Back Button */}
          <button
            onClick={() => setSelectedQuiz(null)}
            className="inline-flex items-center gap-2 text-white hover:text-noir-muted transition"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Quizzes
          </button>

          {/* Quiz Header */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h2 className="text-2xl font-bold text-white">{selectedQuiz.title}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="rounded-lg bg-noir-sidebar p-4">
                <p className="text-sm text-noir-muted">Total Questions</p>
                <p className="mt-2 text-3xl font-bold text-white">{selectedQuiz.question_count ?? 0}</p>
              </div>
              <div className="rounded-lg bg-noir-sidebar p-4">
                <p className="text-sm text-noir-muted">Created Date</p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {new Date(selectedQuiz.created_at).toLocaleDateString('vi-VN')}
                </p>
              </div>
              <div className="rounded-lg bg-noir-sidebar p-4">
                <p className="text-sm text-noir-muted">Students Completed</p>
                <p className="mt-2 text-3xl font-bold text-white">{quizAttempts[selectedQuiz.id]?.length ?? 0}</p>
              </div>
            </div>
          </div>

          {/* Student Results */}
          <div className="rounded-lg border border-noir-border bg-noir-card p-6">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
              <Users className="h-5 w-5" />
              Student Results ({quizAttempts[selectedQuiz.id]?.length ?? 0})
            </h3>

            {loadingAttempts === selectedQuiz.id ? (
              <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4 text-center">
                <p className="text-sm text-noir-muted">Loading quiz attempts...</p>
              </div>
            ) : (quizAttempts[selectedQuiz.id]?.length ?? 0) > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-noir-sidebar border-b border-noir-border">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-white">Student Name</th>
                      <th className="px-4 py-3 text-left font-semibold text-white">Email</th>
                      <th className="px-4 py-3 text-left font-semibold text-white">Score</th>
                      <th className="px-4 py-3 text-left font-semibold text-white">Max Score</th>
                      <th className="px-4 py-3 text-left font-semibold text-white">Percentage</th>
                      <th className="px-4 py-3 text-left font-semibold text-white">Attempted Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-noir-border">
                    {quizAttempts[selectedQuiz.id].map((result: any, idx: number) => (
                      <tr key={idx} className="hover:bg-noir-sidebar/50 transition">
                        <td className="px-4 py-3 text-white">{result.student_email}</td>
                        <td className="px-4 py-3 text-noir-muted text-sm">{result.student_email}</td>
                        <td className="px-4 py-3 text-white font-medium">{Number(result.score ?? 0).toFixed(1)}</td>
                        <td className="px-4 py-3 text-noir-muted">{Number(result.max_score ?? 10).toFixed(1)}</td>
                        <td className="px-4 py-3">
                          {(() => {
                            const maxScore = Number(result.max_score ?? 10)
                            const percentage = Number(
                              typeof result.percentage === 'number'
                                ? result.percentage
                                : maxScore > 0
                                  ? ((Number(result.score ?? 0) / maxScore) * 100)
                                  : 0,
                            )
                            const badgeClass = percentage >= 70
                              ? 'bg-green-500/20 text-green-300'
                              : percentage >= 50
                                ? 'bg-yellow-500/20 text-yellow-300'
                                : 'bg-red-500/20 text-red-300'

                            return (
                              <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${badgeClass}`}>
                                {percentage.toFixed(1)}%
                              </span>
                            )
                          })()}
                        </td>
                        <td className="px-4 py-3 text-xs text-noir-muted">
                          {new Date(result.submitted_at).toLocaleDateString('vi-VN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-noir-muted">No students have attempted this quiz yet</p>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Quizzes List */}
          {selectedCourseId ? (
            <div className="rounded-lg border border-noir-border bg-noir-card p-6">
              <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
                <Zap className="h-5 w-5" />
                Quizzes ({quizzes.length})
              </h3>

              {quizzes.length > 0 ? (
                <div className="space-y-2">
                  {quizzes.map((quiz) => (
                    <button
                      key={quiz.id}
                      onClick={() => void handleSelectQuiz(quiz)}
                      className="w-full flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-4 hover:bg-noir-border transition text-left"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-white">{quiz.title}</p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-noir-muted">
                          <span>{quiz.question_count ?? 0} questions</span>
                          <span>{new Date(quiz.created_at).toLocaleDateString('vi-VN')}</span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {quiz.attempts_count ?? 0} attempts
                          </span>
                        </div>
                      </div>
                      <BarChart3 className="h-5 w-5 text-white" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-noir-muted">No quizzes in this course</p>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-noir-border bg-noir-sidebar p-8 text-center">
              <Zap className="mx-auto h-12 w-12 text-noir-muted" />
              <p className="mt-3 text-sm text-noir-muted">Select a course to view its quizzes</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
