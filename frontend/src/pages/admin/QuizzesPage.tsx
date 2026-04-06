import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Brain, CheckCircle2, Plus, Sparkles, Trash2, Type } from 'lucide-react'
import { apiDelete, apiGet, apiPost } from '../../lib/dashboardApi'
import { SearchField, SectionCard, SortChip, StatCard } from '../../components/admin/AdminDashboardParts'

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
}

interface QuizQuestionItem {
  question?: string
  options?: string[]
  correct_option?: string
  explanation?: string
}

interface QuizItem {
  id: number
  subject: number
  title: string
  description?: string | null
  chapter?: string | null
  question_count?: number
  questions?: QuizQuestionItem[]
  is_generated?: boolean
  created_at: string
}

type QuizMode = 'manual' | 'ai'

type QuizQuestionForm = {
  question: string
  options: [string, string, string, string]
  correct_option: 'A' | 'B' | 'C' | 'D'
  explanation: string
}

function createEmptyQuestion() {
  return {
    question: '',
    options: ['', '', '', ''] as QuizQuestionForm['options'],
    correct_option: 'A' as const,
    explanation: '',
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('vi-VN')
}

export function QuizzesPage() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [loadingSubjects, setLoadingSubjects] = useState(false)
  const [loadingQuizzes, setLoadingQuizzes] = useState(false)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [mode, setMode] = useState<QuizMode>('manual')
  const [submitting, setSubmitting] = useState(false)

  const [manualTitle, setManualTitle] = useState('')
  const [manualDescription, setManualDescription] = useState('')
  const [manualChapter, setManualChapter] = useState('')
  const [manualQuestions, setManualQuestions] = useState<QuizQuestionForm[]>([createEmptyQuestion()])

  const [aiTitle, setAiTitle] = useState('')
  const [aiDescription, setAiDescription] = useState('')
  const [aiChapter, setAiChapter] = useState('')
  const [aiTopic, setAiTopic] = useState('')
  const [aiQuestionCount, setAiQuestionCount] = useState('5')

  useEffect(() => {
    void loadSubjects()
  }, [])

  useEffect(() => {
    if (selectedSubjectId) {
      void loadQuizzes(selectedSubjectId)
    }
  }, [selectedSubjectId])

  async function loadSubjects() {
    setLoadingSubjects(true)
    const result = await apiGet<SubjectItem[]>('/subjects/manage/')
    const nextSubjects = result.data ?? []
    setSubjects(nextSubjects)
    setMessage(result.error ?? '')
    setLoadingSubjects(false)

    if (!selectedSubjectId && nextSubjects.length > 0) {
      setSelectedSubjectId(String(nextSubjects[0].id))
    }
  }

  async function loadQuizzes(subjectId: string) {
    setLoadingQuizzes(true)
    const result = await apiGet<QuizItem[]>(`/chat/quizzes/?subject_id=${subjectId}`)
    setQuizzes(result.data ?? [])
    setMessage(result.error ?? '')
    setLoadingQuizzes(false)
  }

  const selectedSubject = useMemo(
    () => subjects.find((subject) => String(subject.id) === selectedSubjectId) ?? null,
    [selectedSubjectId, subjects],
  )

  const stats = useMemo(
    () => ({
      totalSubjects: subjects.length,
      quizCount: quizzes.length,
      aiCount: quizzes.filter((quiz) => quiz.is_generated).length,
      manualCount: quizzes.filter((quiz) => !quiz.is_generated).length,
    }),
    [quizzes, subjects],
  )

  const filteredQuizzes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return quizzes
      .filter((quiz) => {
        if (!query) {
          return true
        }

        return [quiz.title, quiz.description ?? '', quiz.chapter ?? '', String(quiz.question_count ?? 0)].join(' ').toLowerCase().includes(query)
      })
      .slice()
      .sort((left, right) => right.created_at.localeCompare(left.created_at))
  }, [quizzes, searchQuery])

  function appendQuestion() {
    setManualQuestions((current) => [...current, createEmptyQuestion()])
  }

  function updateQuestion(index: number, field: keyof QuizQuestionForm, value: string) {
    setManualQuestions((current) =>
      current.map((question, currentIndex) => {
        if (currentIndex !== index) {
          return question
        }

        if (field === 'options') {
          return question
        }

        return { ...question, [field]: value } as QuizQuestionForm
      }),
    )
  }

  function updateQuestionOption(questionIndex: number, optionIndex: number, value: string) {
    setManualQuestions((current) =>
      current.map((question, currentIndex) => {
        if (currentIndex !== questionIndex) {
          return question
        }

        const nextOptions = [...question.options] as QuizQuestionForm['options']
        nextOptions[optionIndex] = value
        return { ...question, options: nextOptions }
      }),
    )
  }

  function removeQuestion(index: number) {
    setManualQuestions((current) => (current.length > 1 ? current.filter((_, currentIndex) => currentIndex !== index) : current))
  }

  function resetManualForm() {
    setManualTitle('')
    setManualDescription('')
    setManualChapter('')
    setManualQuestions([createEmptyQuestion()])
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedSubject) {
      setMessage('Chọn subject trước khi tạo quiz.')
      return
    }

    const normalizedQuestions = manualQuestions
      .map((question) => ({
        question: question.question.trim(),
        options: question.options.map((option) => option.trim()),
        correct_option: question.correct_option,
        explanation: question.explanation.trim(),
      }))
      .filter((question) => question.question.length > 0)

    if (!manualTitle.trim()) {
      setMessage('Nhập tiêu đề quiz.')
      return
    }

    if (normalizedQuestions.length === 0) {
      setMessage('Thêm ít nhất 1 câu hỏi.')
      return
    }

    if (normalizedQuestions.some((question) => question.options.some((option) => !option))) {
      setMessage('Mỗi câu hỏi cần đủ 4 lựa chọn.')
      return
    }

    setSubmitting(true)
    setMessage('')

    const result = await apiPost<QuizItem>('/chat/quizzes/', {
      subject: selectedSubject.id,
      title: manualTitle.trim(),
      description: manualDescription.trim(),
      chapter: manualChapter.trim(),
      questions: normalizedQuestions,
      is_active: true,
    })

    if (result.error || !result.data) {
      setMessage(result.error ?? 'Không thể tạo quiz thủ công.')
      setSubmitting(false)
      return
    }

    await loadQuizzes(selectedSubjectId)
    resetManualForm()
    setMessage('Đã tạo quiz thủ công thành công.')
    setSubmitting(false)
  }

  async function handleAiGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedSubject) {
      setMessage('Chọn subject trước khi generate quiz.')
      return
    }

    setSubmitting(true)
    setMessage('')

    const result = await apiPost<QuizItem>('/chat/quizzes/generate/', {
      subject_code: selectedSubject.subject_code,
      title: aiTitle.trim(),
      description: aiDescription.trim(),
      chapter: aiChapter.trim(),
      topic: aiTopic.trim(),
      num_questions: aiQuestionCount,
    })

    if (result.error || !result.data) {
      setMessage(result.error ?? 'Không thể generate quiz bằng AI.')
      setSubmitting(false)
      return
    }

    await loadQuizzes(selectedSubjectId)
    setAiTitle('')
    setAiDescription('')
    setAiChapter('')
    setAiTopic('')
    setAiQuestionCount('5')
    setMessage('Đã generate quiz bằng AI thành công.')
    setSubmitting(false)
  }

  async function handleDeleteQuiz(quizId: number) {
    const confirmed = window.confirm('Xoá quiz này?')
    if (!confirmed) {
      return
    }

    const result = await apiDelete<null>(`/chat/quizzes/${quizId}/`)
    if (result.error) {
      setMessage(result.error)
      return
    }

    await loadQuizzes(selectedSubjectId)
    setMessage('Đã xoá quiz.')
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-slate-900">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Architect Admin</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-slate-950 sm:text-[2.45rem]">Quizzes</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Chọn một subject để quản lý quiz. Có thể tạo thủ công hoặc generate bằng AI từ tài liệu của subject đang chọn.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition ${
              mode === 'manual'
                ? 'bg-blue-600 text-white shadow-[0_14px_28px_rgba(37,99,235,0.22)]'
                : 'border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <Type className="h-4 w-4" />
            Tạo thủ công
          </button>

          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition ${
              mode === 'ai'
                ? 'bg-slate-900 text-white shadow-[0_14px_28px_rgba(15,23,42,0.22)]'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            AI generate
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Subjects" value={stats.totalSubjects} hint="Chọn subject trước khi tạo quiz" tone="blue" icon={Brain} />
        <StatCard label="Quizzes" value={stats.quizCount} hint="Tổng quiz của subject đang chọn" tone="emerald" icon={CheckCircle2} />
        <StatCard label="Manual" value={stats.manualCount} hint="Quiz tạo bằng tay" tone="amber" icon={Type} />
        <StatCard label="AI" value={stats.aiCount} hint="Quiz generate bằng AI" tone="slate" icon={Sparkles} />
      </div>

      {message ? <p className="text-sm text-slate-500">{message}</p> : null}
      {loadingSubjects ? <p className="text-sm text-slate-500">Loading subjects...</p> : null}

      <SectionCard className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-slate-700 lg:max-w-md">
            Subject
            <select
              value={selectedSubjectId}
              onChange={(event) => setSelectedSubjectId(event.target.value)}
              className="h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-200 focus:bg-white"
            >
              <option value="">Select a subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_code} - {subject.subject_name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-3">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search quizzes..." />
            <SortChip label="Newest first" />
          </div>
        </div>

        <div className="border-b border-slate-100 px-5 py-4 text-sm text-slate-500">
          {selectedSubject ? `${selectedSubject.subject_code} - ${selectedSubject.subject_name}` : 'Select a subject'}
        </div>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.9fr]">
        <SectionCard className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-950">{mode === 'manual' ? 'Create quiz manually' : 'AI quiz generator'}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === 'manual'
                    ? 'Nhập trực tiếp câu hỏi, đáp án và giải thích.'
                    : 'Dùng subject hiện tại để generate quiz từ tài liệu/chapter.'}
                </p>
              </div>
            </div>
          </div>

          {mode === 'manual' ? (
            <form className="space-y-5 px-5 py-5" onSubmit={handleManualSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  Title
                  <input
                    value={manualTitle}
                    onChange={(event) => setManualTitle(event.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-200 focus:bg-white"
                    placeholder="Quiz giữa kỳ"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  Chapter
                  <input
                    value={manualChapter}
                    onChange={(event) => setManualChapter(event.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-200 focus:bg-white"
                    placeholder="Chương 2"
                  />
                </label>
              </div>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                Description
                <textarea
                  value={manualDescription}
                  onChange={(event) => setManualDescription(event.target.value)}
                  className="min-h-[92px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-200 focus:bg-white"
                  placeholder="Mô tả ngắn cho quiz"
                />
              </label>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-950">Questions</p>
                  <button
                    type="button"
                    onClick={appendQuestion}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-blue-100 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Plus className="h-4 w-4" />
                    Add question
                  </button>
                </div>

                <div className="space-y-4">
                  {manualQuestions.map((question, questionIndex) => (
                    <div key={questionIndex} className="rounded-[1.35rem] border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900">Question {questionIndex + 1}</p>
                        <button
                          type="button"
                          onClick={() => removeQuestion(questionIndex)}
                          className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 transition hover:border-rose-200 hover:text-rose-600"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="mt-4 space-y-4">
                        <label className="space-y-2 text-sm font-medium text-slate-700">
                          Question text
                          <textarea
                            value={question.question}
                            onChange={(event) => updateQuestion(questionIndex, 'question', event.target.value)}
                            className="min-h-[84px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-200"
                            placeholder="Nhập câu hỏi"
                          />
                        </label>

                        <div className="grid gap-3 md:grid-cols-2">
                          {question.options.map((option, optionIndex) => (
                            <label key={optionIndex} className="space-y-2 text-sm font-medium text-slate-700">
                              Option {String.fromCharCode(65 + optionIndex)}
                              <input
                                value={option}
                                onChange={(event) => updateQuestionOption(questionIndex, optionIndex, event.target.value)}
                                className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-blue-200"
                                placeholder={`Đáp án ${String.fromCharCode(65 + optionIndex)}`}
                              />
                            </label>
                          ))}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="space-y-2 text-sm font-medium text-slate-700">
                            Correct option
                            <select
                              value={question.correct_option}
                              onChange={(event) => updateQuestion(questionIndex, 'correct_option', event.target.value)}
                              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-blue-200"
                            >
                              {(['A', 'B', 'C', 'D'] as const).map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="space-y-2 text-sm font-medium text-slate-700">
                            Explanation
                            <input
                              value={question.explanation}
                              onChange={(event) => updateQuestion(questionIndex, 'explanation', event.target.value)}
                              className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-blue-200"
                              placeholder="Giải thích đáp án"
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={resetManualForm}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Plus className="h-4 w-4" />
                  {submitting ? 'Saving...' : 'Create quiz'}
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-5 px-5 py-5" onSubmit={handleAiGenerate}>
              <div className="rounded-[1.35rem] border border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-900">
                AI sẽ dùng subject đang chọn để generate quiz mới dựa trên tài liệu/chủ đề. Tạo xong sẽ tự refresh danh sách.
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  Title
                  <input
                    value={aiTitle}
                    onChange={(event) => setAiTitle(event.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                    placeholder="Quiz AI - Chương 1"
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-slate-700">
                  Chapter
                  <input
                    value={aiChapter}
                    onChange={(event) => setAiChapter(event.target.value)}
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                    placeholder="Chương 1"
                  />
                </label>
              </div>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                Topic
                <input
                  value={aiTopic}
                  onChange={(event) => setAiTopic(event.target.value)}
                  className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                  placeholder="Ôn tập chương 2, nguyên lý..."
                />
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                Description
                <textarea
                  value={aiDescription}
                  onChange={(event) => setAiDescription(event.target.value)}
                  className="min-h-[92px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                  placeholder="Mô tả ngắn cho quiz AI"
                />
              </label>

              <label className="space-y-2 text-sm font-medium text-slate-700">
                Number of questions
                <input
                  value={aiQuestionCount}
                  onChange={(event) => setAiQuestionCount(event.target.value)}
                  className="h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-slate-300 focus:bg-white"
                  placeholder="5"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Sparkles className="h-4 w-4" />
                  {submitting ? 'Generating...' : 'Generate quiz'}
                </button>
              </div>
            </form>
          )}
        </SectionCard>

        <SectionCard className="overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <p className="text-sm font-semibold text-slate-950">Quiz list</p>
            <p className="mt-1 text-sm text-slate-500">Danh sách quiz theo subject đang chọn.</p>
          </div>

          <div className="px-5 py-5">
            {loadingQuizzes ? (
              <p className="text-sm text-slate-500">Loading quizzes...</p>
            ) : filteredQuizzes.length > 0 ? (
              <div className="space-y-3">
                {filteredQuizzes.map((quiz) => (
                  <div key={quiz.id} className="rounded-[1.35rem] border border-slate-200 bg-slate-50 p-4 transition hover:border-blue-200 hover:bg-blue-50/50">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-950">{quiz.title}</p>
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${quiz.is_generated ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                            {quiz.is_generated ? 'AI generated' : 'Manual'}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">{quiz.description || 'No description.'}</p>
                        <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                          <span className="rounded-full bg-white px-2.5 py-1">Chapter: {quiz.chapter || '-'}</span>
                          <span className="rounded-full bg-white px-2.5 py-1">Questions: {quiz.question_count ?? quiz.questions?.length ?? 0}</span>
                          <span className="rounded-full bg-white px-2.5 py-1">Updated: {formatDate(quiz.created_at)}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteQuiz(quiz.id)}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-rose-100 bg-white px-3 text-sm font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                    </div>

                    {quiz.questions?.length ? (
                      <div className="mt-4 space-y-2 rounded-2xl border border-white/80 bg-white p-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">Preview questions</p>
                        <div className="space-y-2">
                          {quiz.questions.slice(0, 2).map((question, questionIndex) => (
                            <div key={questionIndex} className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                              <p className="font-medium text-slate-900">Q{questionIndex + 1}. {question.question || 'Untitled question'}</p>
                              <p className="mt-1 text-slate-500">{question.options?.filter(Boolean).join(' · ') || 'No options provided'}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[1.35rem] border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
                Chưa có quiz nào cho subject này.
              </div>
            )}
          </div>
        </SectionCard>
      </div>
    </section>
  )
}