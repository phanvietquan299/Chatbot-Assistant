import { useEffect, useState } from 'react'
import { IconBrain, IconTarget, IconClock, IconChevronRight } from '@tabler/icons-react'
import { QuizCard } from './StudentComponents'
import { apiGet } from '../../lib/dashboardApi'

interface QuizItem {
  id: number; subject: number; title: string; question_count?: number; created_at: string
}
interface SubjectItem {
  id: number; subject_code: string; subject_name: string
}

const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Ôn tập Chương 1 — Nhập môn KHMT', question_count: 10, created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'Bài tập Machine Learning', question_count: 15, created_at: new Date().toISOString() },
  { id: 3, subject: 3, title: 'Kiểm tra SQL cơ bản', question_count: 8, created_at: new Date().toISOString() },
  { id: 4, subject: 1, title: 'Thuật toán Đệ quy', question_count: 12, created_at: new Date().toISOString() },
  { id: 5, subject: 2, title: 'RAG System — Retrieval Augmented Generation', question_count: 20, created_at: new Date().toISOString() },
]

export function StudentQuizzes() {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [filter, setFilter] = useState('')
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    Promise.all([
      apiGet<QuizItem[]>('/chat/quizzes/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
    ]).then(([qr, sr]) => {
      setQuizzes(qr.data ?? fallbackQuizzes)
      setSubjects(sr.data ?? [])
    })
  }, [])

  const filtered = quizzes.filter(q =>
    q.title.toLowerCase().includes(filter.toLowerCase())
  )

  const startQuiz = (quiz: QuizItem) => {
    setActiveQuiz(quiz)
    setAnswers({})
    setSubmitted(false)
  }

  return (
    <div className="space-y-5">
      {!activeQuiz ? (
        <>
          {/* ── Header ────────────────────────────────────────── */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[1.4rem] font-black text-white">Quiz kiểm tra</h2>
              <p className="mt-1 text-sm text-white/45">{quizzes.length} bài kiểm tra khả dụng</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
              <IconBrain className="h-4 w-4 text-white/30" />
              <input
                value={filter}
                onChange={e => setFilter(e.target.value)}
                placeholder="Tìm bài quiz..."
                className="w-48 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          {/* ── Stats ──────────────────────────────────────────── */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Tổng quiz', value: quizzes.length, color: 'amber' },
              { label: 'Tổng câu hỏi', value: quizzes.reduce((s, q) => s + (q.question_count ?? 0), 0), color: 'sky' },
              { label: 'Thời gian TB', value: `${Math.round(quizzes.reduce((s, q) => s + (q.question_count ?? 0) * 2, 0) / Math.max(quizzes.length, 1))} phút`, color: 'violet' },
            ].map(({ label, value, color }) => (
              <div key={label} className="glass-card flex items-center gap-3 p-4">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-${color}-400/20 bg-${color}-400/10`}>
                  <IconBrain className={`h-5 w-5 text-${color}-300`} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
                  <p className="mt-1 text-xl font-black text-white">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── Quiz grid ───────────────────────────────────────── */}
          {filtered.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map(quiz => {
                const subject = subjects.find(s => s.id === quiz.subject)
                return (
                  <QuizCard
                    key={quiz.id}
                    title={quiz.title}
                    subjectCode={subject?.subject_code}
                    questionCount={quiz.question_count ?? 0}
                    createdAt={quiz.created_at}
                    onStart={() => startQuiz(quiz)}
                  />
                )
              })}
            </div>
          ) : (
            <div className="glass-card flex flex-col items-center justify-center gap-3 py-16">
              <IconBrain className="h-12 w-12 text-white/15" />
              <p className="text-sm text-white/40">Không có bài quiz nào phù hợp</p>
            </div>
          )}
        </>
      ) : (
        /* ── Quiz taking interface ─────────────────────────────── */
        <div className="glass-card overflow-hidden">
          <div className="flex items-center gap-4 border-b border-white/[0.07] px-6 py-4">
            <button
              onClick={() => setActiveQuiz(null)}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sm text-white/50 transition hover:border-white/20 hover:text-white"
            >
              ←
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{activeQuiz.title}</p>
              <p className="mt-0.5 text-xs text-white/40">{activeQuiz.question_count ?? 0} câu hỏi</p>
            </div>
            <button
              onClick={() => { setSubmitted(true); }}
              className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-5 py-2 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20"
            >
              Nộp bài
            </button>
          </div>

          <div className="p-6">
            {/* Placeholder quiz questions — integrate with real quiz API */}
            <div className="space-y-6">
              {submitted ? (
                <div className="flex flex-col items-center gap-4 py-12 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10">
                    <span className="text-3xl font-black text-emerald-300">✓</span>
                  </div>
                  <div>
                    <p className="text-xl font-black text-white">Đã nộp bài thành công!</p>
                    <p className="mt-2 text-sm text-white/50">Kết quả sẽ được cập nhật sau khi giáo viên chấm điểm.</p>
                  </div>
                  <button
                    onClick={() => setActiveQuiz(null)}
                    className="rounded-xl border border-sky-400/30 bg-sky-400/10 px-6 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/20"
                  >
                    Quay lại danh sách quiz
                  </button>
                </div>
              ) : (
                <div className="space-y-8">
                  {activeQuiz.question_count && activeQuiz.question_count > 0
                    ? Array.from({ length: Math.min(activeQuiz.question_count, 5) }, (_, i) => (
                        <div key={i} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                          <p className="text-sm font-semibold text-white">
                            <span className="mr-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-xs font-bold text-amber-300">
                              {i + 1}
                            </span>
                            Câu hỏi mẫu #{i + 1}
                          </p>
                          <p className="mt-3 text-sm text-white/60">Nội dung câu hỏi sẽ được tải từ API khi kết nối backend.</p>
                          <div className="mt-4 space-y-2">
                            {['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'].map((opt, j) => (
                              <label key={j} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm text-white/70 transition hover:border-white/15 hover:bg-white/[0.05]">
                                <input type="radio" name={`q-${i}`} className="accent-emerald-400" />
                                {opt}
                              </label>
                            ))}
                          </div>
                        </div>
                      ))
                    : <p className="text-center text-sm text-white/30">Quiz này chưa có câu hỏi.</p>
                  }
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
