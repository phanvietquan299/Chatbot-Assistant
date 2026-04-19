import { useEffect, useState } from 'react'
import { HelpCircle, Plus, Edit2, Trash2, AlertCircle } from 'lucide-react'
import { authFetch } from '../../../lib/dashboardApi'
import { getTeacherQuizzes, type TeacherQuizItem } from '../../../services/teacherService'
import { QuizFormModal } from './QuizFormModal'

interface QuizQuestion {
  question: string
  options: string[]
  correct_option: 'A' | 'B' | 'C' | 'D'
}

export function QuizList() {
  const [rows, setRows] = useState<TeacherQuizItem[]>([])
  const [message, setMessage] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState<TeacherQuizItem | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [fullQuizData, setFullQuizData] = useState<{
    [key: number]: {
      subject: number
      title: string
      description?: string
      chapter?: string
      questions: QuizQuestion[]
    }
  }>({})

  const loadQuizzes = async () => {
    const result = await getTeacherQuizzes()
    setRows(result.data ?? [])
    if (result.error) setMessage(result.error)
  }

  useEffect(() => {
    void loadQuizzes()
  }, [])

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

  const handleDeleteQuiz = async (quizId: number) => {
    if (!confirm('Are you sure you want to delete this quiz?')) {
      return
    }

    setDeleting(quizId)
    setDeleteError('')

    try {
      const response = await authFetch(`/chat/quizzes/${quizId}/`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        setDeleteError('Failed to delete quiz')
        return
      }

      await loadQuizzes()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeleting(null)
    }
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
        <button
          onClick={() => {
            setEditingQuiz(null)
            setIsFormOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 transition"
        >
          <Plus className="h-4 w-4" />
          Create Quiz
        </button>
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
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Title</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Questions</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Created</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {rows.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3 text-zinc-900 font-medium">{item.title}</td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">{item.question_count ?? 0} questions</td>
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
                        onClick={() => handleDeleteQuiz(item.id)}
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
        initialData={
          editingQuiz && fullQuizData[editingQuiz.id]
            ? fullQuizData[editingQuiz.id]
            : undefined
        }
      />
    </section>
  )
}
