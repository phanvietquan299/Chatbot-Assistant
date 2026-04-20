import { useEffect, useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import { authFetch } from '../../../lib/dashboardApi'

interface StudentQuizResult {
  quiz_title: string
  quiz_id: number
  score: number
  max_score?: number
  percentage?: number
  correct_count?: number
  total_questions: number
  submitted_at: string
}

interface StudentResultsModalProps {
  isOpen: boolean
  onClose: () => void
  studentEmail?: string
}

export function StudentResultsModal({ isOpen, onClose, studentEmail }: StudentResultsModalProps) {
  const [results, setResults] = useState<StudentQuizResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !studentEmail) return

    const loadResults = async () => {
      setLoading(true)
      setError('')

      try {
        // Fetch quiz attempts for this student across all quizzes
        const response = await authFetch(`/chat/quizzes/?student_email=${encodeURIComponent(studentEmail)}`)
        if (!response.ok) {
          throw new Error('Failed to load results')
        }

        const data = await response.json()
        const quizzes = Array.isArray(data) ? data : data.results || []

        // For each quiz, fetch attempts by this student
        const allResults: StudentQuizResult[] = []
        for (const quiz of quizzes) {
          try {
            const attemptsResponse = await authFetch(
              `/chat/quizzes/${quiz.id}/attempts-summary/?student_email=${encodeURIComponent(studentEmail)}`,
            )
            if (attemptsResponse.ok) {
              const attempts = await attemptsResponse.json()
              const studentAttempts = Array.isArray(attempts)
                ? attempts
                : attempts.attempts || []
              
              studentAttempts.forEach((attempt: any) => {
                if (attempt.student_email === studentEmail) {
                  allResults.push({
                    quiz_title: quiz.title,
                    quiz_id: quiz.id,
                    score: attempt.score,
                    max_score: attempt.max_score,
                    percentage: attempt.percentage,
                    correct_count: attempt.correct_count,
                    total_questions: attempt.total_questions,
                    submitted_at: attempt.submitted_at,
                  })
                }
              })
            }
          } catch (err) {
            console.error(`Failed to load attempts for quiz ${quiz.id}`, err)
          }
        }

        setResults(allResults)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load results')
      } finally {
        setLoading(false)
      }
    }

    void loadResults()
  }, [isOpen, studentEmail])

  if (!isOpen) return null

  const calculateStats = () => {
    if (results.length === 0) return { avgScore: 0, passCount: 0 }
    const totalScore = results.reduce((sum, r) => {
      const maxScore = typeof r.max_score === 'number' ? r.max_score : 10
      const percent = typeof r.percentage === 'number' ? r.percentage : (r.score / maxScore) * 100
      return sum + percent
    }, 0)
    const passCount = results.filter((r) => {
      const maxScore = typeof r.max_score === 'number' ? r.max_score : 10
      const percent = typeof r.percentage === 'number' ? r.percentage : (r.score / maxScore) * 100
      return percent >= 50
    }).length
    return {
      avgScore: (totalScore / results.length).toFixed(1),
      passCount,
    }
  }

  const stats = calculateStats()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-lg border border-zinc-200 bg-white shadow-lg my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">Quiz Results</h2>
            <p className="text-xs text-zinc-600">{studentEmail}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-600 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6 p-6 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="h-8 w-8 rounded-full border-4 border-zinc-200 border-t-blue-600 animate-spin mx-auto mb-2"></div>
                <p className="text-sm text-zinc-600">Loading results...</p>
              </div>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
              <p className="text-sm text-zinc-600">No quiz attempts yet</p>
            </div>
          ) : (
            <>
              {/* Stats Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
                  <p className="text-xs text-blue-600 font-medium">Average Score</p>
                  <p className="text-2xl font-bold text-blue-900 mt-1">{stats.avgScore}%</p>
                </div>
                <div className="rounded-lg bg-green-50 border border-green-200 p-4">
                  <p className="text-xs text-green-600 font-medium">Passed Quizzes</p>
                  <p className="text-2xl font-bold text-green-900 mt-1">
                    {stats.passCount}/{results.length}
                  </p>
                </div>
              </div>

              {/* Results Table */}
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-zinc-900">Attempts</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50">
                      <tr>
                        <th className="px-3 py-3 text-left font-medium text-zinc-700">Quiz</th>
                        <th className="px-3 py-3 text-center font-medium text-zinc-700">Score</th>
                        <th className="px-3 py-3 text-center font-medium text-zinc-700">%</th>
                        <th className="px-3 py-3 text-center font-medium text-zinc-700">Status</th>
                        <th className="px-3 py-3 text-left font-medium text-zinc-700">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {results.map((result) => {
                        const maxScore = typeof result.max_score === 'number' ? result.max_score : 10
                        const percentage = typeof result.percentage === 'number' ? result.percentage : (result.score / maxScore) * 100
                        const passed = percentage >= 50
                        return (
                          <tr key={`${result.quiz_id}-${result.submitted_at}`} className="hover:bg-zinc-50">
                            <td className="px-3 py-3 text-zinc-900 font-medium">{result.quiz_title}</td>
                            <td className="px-3 py-3 text-center text-zinc-600">
                              {result.score.toFixed(1)}/{maxScore}
                              {typeof result.correct_count === 'number' ? (
                                <span className="ml-1 text-xs text-zinc-500">({result.correct_count}/{result.total_questions} đúng)</span>
                              ) : null}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span
                                className={`inline-flex px-2 py-1 rounded-full text-xs font-bold ${
                                  passed
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {percentage.toFixed(1)}%
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span
                                className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                                  passed
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-orange-100 text-orange-700'
                                }`}
                              >
                                {passed ? 'Passed' : 'Failed'}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-zinc-600 text-xs">
                              {new Date(result.submitted_at).toLocaleDateString('vi-VN')}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-200 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
