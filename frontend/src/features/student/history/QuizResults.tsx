import { useEffect, useState } from 'react'
import { X, Award, BarChart3, Clock, User } from 'lucide-react'
import { getStudentQuizzes, getStudentQuizAttempts, type StudentQuizItem } from '../../../services/studentService'

interface QuizAttempt {
  attempt_id: number
  student_id: number
  student_email: string
  score: number
  max_score?: number
  percentage?: number
  correct_count?: number
  total_questions: number
  submitted_at: string
}

export function QuizResults() {
  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([])
  const [message, setMessage] = useState('')
  const [selectedQuizId, setSelectedQuizId] = useState<number | null>(null)
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([])
  const [loadingAttempts, setLoadingAttempts] = useState(false)

  useEffect(() => {
    async function load() {
      const result = await getStudentQuizzes()
      setQuizzes(result.data ?? [])
      if (result.error) setMessage(result.error)
    }

    void load()
  }, [])

  const handleViewResults = async (quizId: number) => {
    setSelectedQuizId(quizId)
    setLoadingAttempts(true)
    try {
      const result = await getStudentQuizAttempts(quizId)
      if (result.data?.attempts) {
        setQuizAttempts(result.data.attempts)
      }
    } catch (err) {
      console.error('Error loading quiz attempts:', err)
    } finally {
      setLoadingAttempts(false)
    }
  }

  const selectedQuiz = quizzes.find((q) => q.id === selectedQuizId)
  const studentEmail = window.localStorage.getItem('authEmail') || ''

  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <Award className="h-5 w-5 text-purple-600" />
          <h2 className="text-lg font-semibold text-zinc-900">Quiz Results</h2>
          <span className="text-xs text-zinc-500">({quizzes.length} total)</span>
        </div>

        {quizzes.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
            <Award className="mx-auto h-12 w-12 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-600">No quizzes available yet.</p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {quizzes.map((quiz) => (
                <button
                  key={quiz.id}
                  onClick={() => handleViewResults(quiz.id)}
                  className={`w-full text-left rounded-lg border-2 p-4 transition ${
                    selectedQuizId === quiz.id
                      ? 'border-purple-600 bg-purple-50'
                      : 'border-zinc-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-zinc-900">{quiz.title}</h3>
                      <p className="mt-1 text-xs text-zinc-600">
                        {quiz.subject_name ? `${quiz.subject_name} • ` : ''}
                        {quiz.question_count || 0} questions
                        {quiz.chapter && ` • Chương ${quiz.chapter}`}
                        {quiz.description && ` • ${quiz.description}`}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        Created: {new Date(quiz.created_at).toLocaleDateString('vi-VN')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                      View Results
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {message && (
          <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <p className="text-xs text-yellow-700">{message}</p>
          </div>
        )}
      </div>

      {/* Results Modal */}
      {selectedQuizId && selectedQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-zinc-200 bg-white shadow-lg">
            {/* Modal Header */}
            <div className="sticky top-0 flex items-center justify-between border-b border-zinc-200 bg-white px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900">{selectedQuiz.title} - Results</h3>
                  <p className="mt-1 text-sm text-zinc-600">
                    {selectedQuiz.subject_name ? `${selectedQuiz.subject_name} • ` : ''}
                    {selectedQuiz.question_count || 0} questions
                    {selectedQuiz.chapter ? ` • Chương ${selectedQuiz.chapter}` : ''}
                  </p>
              </div>
              <button
                onClick={() => {
                  setSelectedQuizId(null)
                  setQuizAttempts([])
                }}
                className="rounded-lg p-1 text-zinc-600 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {loadingAttempts ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-20 animate-pulse rounded-lg bg-zinc-200"></div>
                  ))}
                </div>
              ) : quizAttempts.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
                  <BarChart3 className="mx-auto h-12 w-12 text-zinc-300" />
                  <p className="mt-3 text-sm text-zinc-600">No attempts yet. Take the quiz to see your results.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {quizAttempts.map((attempt) => {
                    const maxScore = typeof attempt.max_score === 'number' ? attempt.max_score : 10
                    const percentage = typeof attempt.percentage === 'number'
                      ? Math.round(attempt.percentage)
                      : Math.round((attempt.score / maxScore) * 100)
                    const isPassed = percentage >= 70

                    return (
                      <div
                        key={attempt.attempt_id}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 hover:bg-zinc-100 transition"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-zinc-600" />
                              <p className="text-sm font-medium text-zinc-900">{attempt.student_email}</p>
                            </div>

                            <div className="mt-2 grid grid-cols-3 gap-4">
                              <div>
                                <p className="text-xs text-zinc-600">Score</p>
                                <p className="mt-1 text-lg font-bold text-zinc-900">
                                  {attempt.score.toFixed(1)} / {maxScore}
                                  {typeof attempt.correct_count === 'number' ? (
                                    <span className="ml-2 text-xs font-medium text-zinc-600">({attempt.correct_count}/{attempt.total_questions} đúng)</span>
                                  ) : null}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-zinc-600">Percentage</p>
                                <p
                                  className={`mt-1 text-lg font-bold ${
                                    isPassed ? 'text-green-600' : 'text-red-600'
                                  }`}
                                >
                                  {percentage}%
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-zinc-600">Submitted</p>
                                <p className="mt-1 text-xs font-medium text-zinc-900">
                                  {new Date(attempt.submitted_at).toLocaleDateString('vi-VN', {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div
                            className={`rounded-lg px-3 py-2 text-center ${
                              isPassed
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            <p className="text-xs font-semibold">
                              {isPassed ? 'PASSED' : 'FAILED'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
