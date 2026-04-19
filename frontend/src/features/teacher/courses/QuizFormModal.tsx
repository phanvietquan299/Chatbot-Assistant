import { useEffect, useState } from 'react'
import { X, Plus, Trash2, AlertCircle, Sparkles } from 'lucide-react'
import { authFetch, apiPost, type ApiResult } from '../../../lib/dashboardApi'
import { getMySubjects, type TeacherSubjectItem } from '../../../services/teacherService'
import { useToast } from '../../../shared/hooks/useToast'
import { Toast } from '../../../shared/components/Toast'

interface QuizQuestion {
  question: string
  options: string[]
  correct_option: 'A' | 'B' | 'C' | 'D'
}

interface GeneratedQuizResponse {
  questions: QuizQuestion[]
  title: string
  description?: string
}

interface QuizFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  quizId?: number
  defaultSubjectId?: number
  initialData?: {
    subject: number
    title: string
    description?: string
    chapter?: string
    questions: QuizQuestion[]
  }
}

const EMPTY_QUESTION: QuizQuestion = {
  question: '',
  options: ['', '', '', ''],
  correct_option: 'A',
}

export function QuizFormModal({
  isOpen,
  onClose,
  onSuccess,
  quizId,
  defaultSubjectId,
  initialData,
}: QuizFormModalProps) {
  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [selectedSubject, setSelectedSubject] = useState<number | null>(defaultSubjectId ?? null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [chapter, setChapter] = useState('')
  const [questions, setQuestions] = useState<QuizQuestion[]>([EMPTY_QUESTION])
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const { toasts, removeToast, success } = useToast()

  useEffect(() => {
    async function loadSubjects() {
      const result = await getMySubjects()
      setSubjects(result.data ?? [])
    }

    if (isOpen) {
      loadSubjects()
      if (initialData) {
        setSelectedSubject(initialData.subject)
        setTitle(initialData.title)
        setDescription(initialData.description || '')
        setChapter(initialData.chapter || '')
        setQuestions(initialData.questions.length > 0 ? initialData.questions : [EMPTY_QUESTION])
      } else {
        setSelectedSubject(defaultSubjectId ?? null)
        setTitle('')
        setDescription('')
        setChapter('')
        setQuestions([EMPTY_QUESTION])
      }
      setError('')
    }
  }, [isOpen, defaultSubjectId, initialData])

  const updateQuestion = (index: number, field: keyof QuizQuestion, value: any) => {
    const updated = [...questions]
    if (field === 'options') {
      updated[index].options = value
    } else {
      ;(updated[index] as any)[field] = value
    }
    setQuestions(updated)
  }

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const updated = [...questions]
    updated[qIndex].options[oIndex] = value
    setQuestions(updated)
  }

  const addQuestion = () => {
    setQuestions([...questions, { ...EMPTY_QUESTION }])
  }

  const removeQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index))
    }
  }

  const validateForm = (): boolean => {
    if (!selectedSubject) {
      setError('Please select a subject')
      return false
    }

    if (!title.trim()) {
      setError('Please enter a quiz title')
      return false
    }

    if (questions.length === 0) {
      setError('Please add at least one question')
      return false
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.question.trim()) {
        setError(`Question ${i + 1}: Please enter question text`)
        return false
      }
      if (q.options.some(opt => !opt.trim())) {
        setError(`Question ${i + 1}: All options must be filled`)
        return false
      }
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) return

    setSaving(true)
    setError('')

    try {
      const payload = {
        subject: selectedSubject,
        title: title.trim(),
        description: description.trim(),
        chapter: chapter.trim(),
        questions: questions.map(q => ({
          question: q.question.trim(),
          options: q.options.map(opt => opt.trim()),
          correct_option: q.correct_option,
        })),
      }

      let result
      if (quizId) {
        // PUT request for update
        const response = await authFetch(`/chat/quizzes/${quizId}/`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        if (!response.ok) {
          throw new Error('Failed to update quiz')
        }
        success(`Quiz "${title}" updated successfully`)
      } else {
        // POST request for create
        result = await apiPost('/chat/quizzes/', payload)
        if (result.error) {
          throw new Error(result.error)
        }
        success(`Quiz "${title}" created successfully`)
      }

      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleGenerateQuiz = async () => {
    if (!selectedSubject) {
      setError('Please select a subject first')
      return
    }

    if (!title.trim()) {
      setError('Please enter a quiz title first')
      return
    }

    setGenerating(true)
    setError('')

    try {
      const result = await apiPost<GeneratedQuizResponse>('/chat/quizzes/generate/', {
        subject_code: subjects.find(s => s.id === selectedSubject)?.subject_code,
        title: title.trim(),
        description: description.trim(),
        chapter: chapter.trim() || undefined,
        num_questions: 5,
      })

      if (result.error) {
        throw new Error(result.error)
      }

      if (result.data?.questions) {
        setQuestions(result.data.questions)
        setTitle(result.data.title)
        setDescription(result.data.description || '')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setGenerating(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-lg border border-zinc-200 bg-white shadow-lg my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-900">{quizId ? 'Edit Quiz' : 'Create New Quiz'}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-600 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6 max-h-[70vh] overflow-y-auto">
          {/* Subject Selection */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 mb-2">Subject *</label>
            <select
              value={selectedSubject || ''}
              onChange={(e) => setSelectedSubject(e.target.value ? Number(e.target.value) : null)}
              disabled={!!defaultSubjectId || !!quizId}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-zinc-100 disabled:cursor-not-allowed"
              required
            >
              <option value="">Select a subject...</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_name} ({subject.subject_code})
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 mb-2">Quiz Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Chapter 1 Assessment"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 mb-2">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add quiz details..."
              rows={2}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {/* Chapter */}
          <div>
            <label className="block text-sm font-medium text-zinc-900 mb-2">Chapter/Topic (optional)</label>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Chapter 5"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {/* AI Generate Button */}
          {!quizId && selectedSubject && title && (
            <button
              type="button"
              onClick={handleGenerateQuiz}
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-orange-300 bg-orange-50 px-4 py-2 text-sm font-medium text-orange-600 hover:bg-orange-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating...' : 'AI Generate Questions'}
            </button>
          )}

          {/* Questions */}
          <div className="border-t border-zinc-200 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-zinc-900">Questions ({questions.length})</h3>
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100 transition"
              >
                <Plus className="h-3 w-3" />
                Add Question
              </button>
            </div>

            <div className="space-y-6">
              {questions.map((q, qIndex) => (
                <div key={qIndex} className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <label className="block text-sm font-medium text-zinc-900">Question {qIndex + 1} *</label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(qIndex)}
                        className="text-red-600 hover:text-red-700 text-xs"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <textarea
                    value={q.question}
                    onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                    placeholder="Enter question text..."
                    rows={2}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 mb-3"
                  />

                  {/* Options */}
                  <div className="space-y-2 mb-3">
                    {q.options.map((opt, oIndex) => {
                      const optionLetter = String.fromCharCode(65 + oIndex) as 'A' | 'B' | 'C' | 'D'
                      return (
                        <div key={oIndex} className="flex items-center gap-2">
                          <label className="flex items-center gap-2 w-full">
                            <input
                              type="radio"
                              name={`correct-${qIndex}`}
                              checked={q.correct_option === optionLetter}
                              onChange={() => updateQuestion(qIndex, 'correct_option', optionLetter)}
                              className="w-4 h-4 text-blue-600 cursor-pointer"
                            />
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-zinc-200 text-xs font-bold text-zinc-700 flex-shrink-0">
                              {optionLetter}
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
                              placeholder={`Option ${optionLetter}`}
                              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                          </label>
                        </div>
                      )
                    })}
                  </div>

                  <p className="text-xs text-zinc-600">Click radio button to mark correct answer</p>
                </div>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-6 border-t border-zinc-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {saving ? 'Saving...' : quizId ? 'Update Quiz' : 'Create Quiz'}
            </button>
          </div>
        </form>

        <Toast toasts={toasts} onRemove={removeToast} />
      </div>
    </div>
  )
}
