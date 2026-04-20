import { useEffect, useState } from 'react'
import { HelpCircle, Edit2, Trash2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { authFetch } from '../../../lib/dashboardApi'
import { getTeacherQuizzes, getQuizAttempts, type TeacherQuizItem, type QuizAttemptDetail } from '../../../services/teacherService'
import { QuizFormModal } from './QuizFormModal'
import { DeleteConfirmModal } from '../../admin/shared/DeleteConfirmModal'
import { Toast } from '../../../shared/components/Toast'
import { useToast } from '../../../shared/hooks/useToast'

interface QuizQuestion {
  question: string
  options: string[]
  correct_option: 'A' | 'B' | 'C' | 'D'
}

interface QuizListProps {
  subjectId: number
}

export function QuizList({ subjectId }: QuizListProps) {
  const [rows, setRows] = useState<TeacherQuizItem[]>([])
  const [message, setMessage] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<TeacherQuizItem | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TeacherQuizItem | null>(null)
  const [expandedQuizId, setExpandedQuizId] = useState<number | null>(null)
  const [quizAttempts, setQuizAttempts] = useState<{ [key: number]: QuizAttemptDetail[] }>({})
  const [loadingAttempts, setLoadingAttempts] = useState<number | null>(null)
  const [fullQuizData, setFullQuizData] = useState<{
    [key: number]: {
      subject: number
      title: string
      description?: string
      chapter?: string
      questions: QuizQuestion[]
    }
  }>({})

  const { toasts, removeToast, success } = useToast()

  const loadQuizzes = async () => {
    const result = await getTeacherQuizzes(subjectId)
    setRows(result.data ?? [])
    if (result.error) setMessage(result.error)
  }

  useEffect(() => {
    void loadQuizzes()
  }, [subjectId])

  useEffect(() => {
    if (!expandedQuizId) {
      return
    }

    const refreshAttempts = () => {
      setLoadingAttempts(expandedQuizId)
      void getQuizAttempts(expandedQuizId)
        .then((result) => {
          setQuizAttempts((current) => ({
            ...current,
            [expandedQuizId]: result.data ?? [],
          }))
        })
        .catch((err) => {
          console.error('Failed to refresh quiz attempts', err)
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
  }, [expandedQuizId])

  const handleEditQuiz = async (quiz: TeacherQuizItem) => {
    if (!fullQuizData[quiz.id]) {
      try {
        const response = await authFetch(`/chat/quizzes/${quiz.id}/`)
        if (response.ok) {
          const data = await response.json()
          setFullQuizData({
            ...fullQuizData,
            [quiz.id]: {
              subject: data.subject,
              title: data.title,
              description: data.description,
              chapter: data.chapter,
              questions: data.questions || [],
            },
          })
        }
      } catch (err) {
        console.error('Failed to load quiz details', err)
      }
    }
    setEditingQuiz(quiz)
    setIsFormOpen(true)
  }

  const handleDeleteQuiz = (quiz: TeacherQuizItem) => {
    setDeleteTarget(quiz)
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return

    setDeleting(deleteTarget.id)
    setDeleteError('')

    try {
      const response = await authFetch(`/chat/quizzes/${deleteTarget.id}/`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        setDeleteError('Failed to delete quiz')
        return
      }

      success(`Quiz "${deleteTarget.title}" deleted successfully`)
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
      await loadQuizzes()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeleting(null)
    }
  }

  const handleExpandQuiz = async (quizId: number) => {
    if (expandedQuizId === quizId) {
      setExpandedQuizId(null)
      return
    }

    setLoadingAttempts(quizId)
    try {
      const result = await getQuizAttempts(quizId)
      setQuizAttempts((current) => ({
        ...current,
        [quizId]: result.data ?? [],
      }))
    } catch (err) {
      console.error('Failed to load quiz attempts', err)
    } finally {
      setLoadingAttempts(null)
    }

    setExpandedQuizId(quizId)
  }

  const handleFormClose = () => {
    setIsFormOpen(false)
    setEditingQuiz(null)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-zinc-900">Quizzes</h2>
          <span className="text-xs text-zinc-500">({rows.length} quizzes)</span>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
            <HelpCircle className="mx-auto h-12 w-12 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-600">No quizzes created yet. Create your first quiz!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50">
                <tr>
                  <th className="w-8 px-4 py-3"></th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Title</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Questions</th>
                  <th className="px-4 py-3 text-center font-medium text-zinc-700">Attempts</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Created</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => void handleExpandQuiz(item.id)}
                        className="rounded p-1 hover:bg-zinc-100 transition text-zinc-600"
                      >
                        {expandedQuizId === item.id ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-zinc-900 font-medium">{item.title}</td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">{item.question_count ?? 0} questions</td>
                    <td className="px-4 py-3 text-center text-zinc-600 text-xs font-medium">
                      {quizAttempts[item.id]?.length ?? 0}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">
                      {new Date(item.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => handleEditQuiz(item)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 transition"
                      >
                        <Edit2 className="h-3 w-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteQuiz(item)}
                        disabled={deleting === item.id}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                      >
                        <Trash2 className="h-3 w-3" />
                        {deleting === item.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Expanded Quiz Attempts */}
            {expandedQuizId && (
              <div className="border-t border-zinc-200 mt-4 pt-4">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-zinc-900 mb-3">
                    Student Attempts ({quizAttempts[expandedQuizId]?.length ?? 0})
                  </h3>

                  {loadingAttempts === expandedQuizId ? (
                    <div className="flex items-center justify-center py-6">
                      <div className="text-center">
                        <div className="h-6 w-6 rounded-full border-3 border-zinc-200 border-t-blue-600 animate-spin mx-auto mb-2"></div>
                        <p className="text-xs text-zinc-600">Loading attempts...</p>
                      </div>
                    </div>
                  ) : quizAttempts[expandedQuizId]?.length === 0 ? (
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-center">
                      <p className="text-xs text-zinc-600">No attempts yet</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="border-b border-zinc-200 bg-zinc-50">
                          <tr>
                            <th className="px-3 py-2 text-left font-medium text-zinc-700">Student</th>
                            <th className="px-3 py-2 text-center font-medium text-zinc-700">Score</th>
                            <th className="px-3 py-2 text-center font-medium text-zinc-700">Percentage</th>
                            <th className="px-3 py-2 text-center font-medium text-zinc-700">Status</th>
                            <th className="px-3 py-2 text-left font-medium text-zinc-700">Submitted</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {quizAttempts[expandedQuizId]?.map((attempt) => {
                            const maxScore = typeof attempt.max_score === 'number' ? attempt.max_score : 10
                            const percentage = typeof attempt.percentage === 'number'
                              ? attempt.percentage
                              : (attempt.score / maxScore) * 100
                            const passed = percentage >= 50
                            const attemptId = attempt.id ?? attempt.attempt_id
                            return (
                              <tr key={attemptId} className="hover:bg-zinc-50">
                                <td className="px-3 py-2 text-zinc-900 font-medium">{attempt.student_email}</td>
                                <td className="px-3 py-2 text-center text-zinc-600">
                                  {attempt.score.toFixed(1)}/{maxScore}
                                  {typeof attempt.correct_count === 'number' ? (
                                    <span className="ml-2 text-[11px] text-zinc-500">({attempt.correct_count}/{attempt.total_questions} đúng)</span>
                                  ) : null}
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <span
                                    className={`inline-flex px-2 py-1 rounded text-xs font-bold ${
                                      passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                    }`}
                                  >
                                    {percentage.toFixed(1)}%
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <span
                                    className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                                      passed ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                                    }`}
                                  >
                                    {passed ? 'Passed' : 'Failed'}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-zinc-600">
                                  {new Date(attempt.submitted_at).toLocaleDateString('vi-VN')}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {deleteError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 flex gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700">{deleteError}</p>
          </div>
        )}

        {message && (
          <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <p className="text-xs text-yellow-700">{message}</p>
          </div>
        )}
      </div>

      <QuizFormModal
        isOpen={isFormOpen}
        onClose={handleFormClose}
        onSuccess={() => loadQuizzes()}
        quizId={editingQuiz?.id}
        defaultSubjectId={subjectId}
        initialData={
          editingQuiz && fullQuizData[editingQuiz.id]
            ? fullQuizData[editingQuiz.id]
            : undefined
        }
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeleteTarget(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Quiz"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={deleting !== null}
      />

      <Toast toasts={toasts} onRemove={removeToast} />
    </section>
  )
}
