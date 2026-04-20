import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react'
import { apiGet, apiPost } from '../../../lib/dashboardApi'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'

interface QuizQuestion {
  question: string
  options: string[]
  correct_option?: string
}

interface QuizData {
  id: number
  subject: number
  subject_name?: string
  title: string
  description?: string
  chapter?: string
  question_count: number
  questions: QuizQuestion[]
}

interface QuizAnswer {
  [questionIndex: number]: string
}

export function QuizPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [quiz, setQuiz] = useState<QuizData | null>(null)
  const [answers, setAnswers] = useState<QuizAnswer>({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<{ score?: number; total_questions?: number } | null>(null)

  const quizId = parseInt(id || '', 10)

  useEffect(() => {
    async function loadQuiz() {
      setLoading(true)
      try {
        const response = await apiGet<QuizData>(`/chat/quizzes/${quizId}/`)
        if (response.data) {
          setQuiz(response.data)
          // Initialize answers object
          const initialAnswers: QuizAnswer = {}
          response.data.questions?.forEach((_, index) => {
            initialAnswers[index] = ''
          })
          setAnswers(initialAnswers)
        }
      } catch (err) {
        console.error('Error loading quiz:', err)
      } finally {
        setLoading(false)
      }
    }

    if (quizId) {
      loadQuiz()
    }
  }, [quizId])

  const handleAnswerChange = (questionIndex: number, answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionIndex]: answer,
    }))
  }

  const handleNext = () => {
    if (currentQuestionIndex < (quiz?.questions?.length || 0) - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1)
    }
  }

  const handleSubmitQuiz = async () => {
    setSubmitting(true)
    try {
      // Convert answers object to list format expected by backend
      const answersList = quiz?.questions
        ?.map((question, index) => {
          const selectedOption = answers[index]
          return {
            question_index: index,
            selected_option: selectedOption || '',
          }
        })
        .filter((a) => a.selected_option) || []

      const response = await apiPost<{ score?: number; total_questions?: number }>(
        `/chat/quizzes/${quizId}/submit/`,
        { answers: answersList }
      )

      if (response.data) {
        setResult(response.data)
        setSubmitted(true)
        appEvents.emit(EVENTS.QUIZZES_UPDATED)
      } else if (response.error) {
        console.error('Error submitting quiz:', response.error)
      }
    } catch (err) {
      console.error('Error submitting quiz:', err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="h-8 w-32 animate-pulse rounded bg-zinc-200"></div>
          <div className="mt-4 h-4 w-64 animate-pulse rounded bg-zinc-200"></div>
        </div>
      </div>
    )
  }

  if (!quiz) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50">
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center">
          <p className="text-zinc-600">Quiz not found</p>
          <button
            onClick={() => navigate('/student')}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (submitted && result) {
    const percentage = result.total_questions ? Math.round((result.score! / result.total_questions) * 100) : 0
    const passed = percentage >= 70

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-8">
        <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="flex justify-center">
            {passed ? (
              <CheckCircle className="h-16 w-16 text-green-600" />
            ) : (
              <XCircle className="h-16 w-16 text-red-600" />
            )}
          </div>

          <h2 className="mt-6 text-center text-2xl font-bold text-zinc-900">
            {passed ? 'Great Job!' : 'Quiz Completed'}
          </h2>

          <div className="mt-6 rounded-lg bg-zinc-50 p-4 text-center">
            <p className="text-sm text-zinc-600">Your Score</p>
            <p className="mt-2 text-4xl font-bold text-zinc-900">
              {result.score} / {result.total_questions}
            </p>
            <p className="mt-1 text-lg font-semibold text-zinc-700">{percentage}%</p>
          </div>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => navigate('/student')}
              className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
            >
              Back to Dashboard
            </button>
            <button
              onClick={() => {
                setSubmitted(false)
                setCurrentQuestionIndex(0)
                setAnswers({})
                setResult(null)
              }}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
            >
              Retake Quiz
            </button>
          </div>
        </div>
      </div>
    )
  }

  const currentQuestion = quiz.questions?.[currentQuestionIndex]
  const totalQuestions = quiz.questions?.length || 0
  const answeredCount = Object.values(answers).filter((a) => a).length

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate('/student')}
            className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-200 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-zinc-900">{quiz.title}</h1>
            <p className="mt-1 text-xs text-zinc-500">
              {quiz.subject_name ? quiz.subject_name : `Subject #${quiz.subject}`}
              {quiz.chapter ? ` • Chương ${quiz.chapter}` : ''}
            </p>
          </div>
          <div className="w-16"></div>
        </div>

        {/* Progress */}
        <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-zinc-900">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
            <p className="text-sm text-zinc-600">
              {answeredCount} of {totalQuestions} answered
            </p>
          </div>
          <div className="h-2 rounded-full bg-zinc-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Question */}
        {currentQuestion && (
          <div className="mb-6 rounded-lg border border-zinc-200 bg-white p-6">
            <h2 className="mb-6 text-lg font-semibold text-zinc-900">{currentQuestion.question}</h2>

            <div className="space-y-3">
              {currentQuestion.options?.map((option, index) => {
                const optionLetter = String.fromCharCode(65 + index)

                return (
                  <label
                    key={index}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 transition ${
                      answers[currentQuestionIndex] === optionLetter
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-zinc-200 bg-white hover:bg-zinc-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQuestionIndex}`}
                      value={optionLetter}
                      checked={answers[currentQuestionIndex] === optionLetter}
                      onChange={() => handleAnswerChange(currentQuestionIndex, optionLetter)}
                      className="h-4 w-4"
                    />
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700">
                      {optionLetter}
                    </span>
                    <span className="flex-1 text-sm font-medium text-zinc-900">{option}</span>
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3">
          <button
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Previous
          </button>

          {currentQuestionIndex < totalQuestions - 1 ? (
            <button
              onClick={handleNext}
              className="flex-1 rounded-lg bg-zinc-600 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 transition"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmitQuiz}
              disabled={submitting}
              className="flex-1 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
