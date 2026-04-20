import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Award, BookOpen, Calendar, ChevronRight, Clock, History, MessageSquare, Plus, Sparkles, TrendingUp, Zap } from 'lucide-react'
import { getStudentAcademicInfo, getStudentQuizzes, getStudentSessions, getStudentSubjects } from '../../../services/studentService'
import { getAuthDisplayName, getAuthEmail } from '../../../shared/lib/auth'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'
import type { StudentAcademicItem, StudentChatSession, StudentQuizItem, StudentSubjectItem } from '../../../services/studentService'

export function StudentDashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const displayName = getAuthDisplayName() || 'Student'
  const email = getAuthEmail()

  const [subjects, setSubjects] = useState<StudentSubjectItem[]>([])
  const [chatSessions, setChatSessions] = useState<StudentChatSession[]>([])
  const [quizzes, setQuizzes] = useState<StudentQuizItem[]>([])
  const [examSchedules, setExamSchedules] = useState<StudentAcademicItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadData() {
      setLoading(true)
      setError('')

      try {
        const subjectsRes = await getStudentSubjects()
        const [sessionsRes, quizzesRes, schedulesRes] = await Promise.all([
          getStudentSessions(),
          getStudentQuizzes(),
          getStudentAcademicInfo(),
        ])

        if (!active) {
          return
        }

        setSubjects(subjectsRes.data ?? [])
        setChatSessions(sessionsRes.data ?? [])
        setQuizzes(quizzesRes.data ?? [])
        setExamSchedules(schedulesRes.data ?? [])

        const notes = [subjectsRes.error, sessionsRes.error, quizzesRes.error, schedulesRes.error].filter(Boolean)
        setError(notes.length > 0 ? notes.join(' | ') : '')
      } catch (err) {
        if (!active) {
          return
        }

        setError(err instanceof Error ? err.message : 'Failed to load dashboard data.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadData()

    const unsubscribe = appEvents.on(EVENTS.CHAT_SESSIONS_UPDATED, () => {
      void loadData()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (loading || location.hash !== '#quizzes') {
      return
    }

    window.requestAnimationFrame(() => {
      document.getElementById('quizzes')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [loading, location.hash])

  const latestSession = chatSessions[0] ?? null

  const stats = useMemo(() => {
    const totalMessages = chatSessions.reduce((sum, session) => sum + (session.message_count ?? 0), 0)
    const activeSubjects = subjects.length
    const availableQuizzes = quizzes.length
    const upcomingExams = examSchedules.length

    return [
      {
        label: 'Môn đang học',
        value: activeSubjects,
        detail: 'Môn bạn được phân quyền',
        icon: BookOpen,
        tone: 'bg-sky-500/15 text-sky-200',
      },
      {
        label: 'Cuộc hội thoại',
        value: chatSessions.length,
        detail: `${totalMessages} tin nhắn được lưu`,
        icon: MessageSquare,
        tone: 'bg-emerald-500/15 text-emerald-200',
      },
      {
        label: 'Quiz khả dụng',
        value: availableQuizzes,
        detail: 'Sẵn sàng làm bài',
        icon: Zap,
        tone: 'bg-amber-500/15 text-amber-200',
      },
      {
        label: 'Lịch thi',
        value: upcomingExams,
        detail: 'Sự kiện học vụ từ backend',
        icon: Calendar,
        tone: 'bg-fuchsia-500/15 text-fuchsia-200',
      },
    ]
  }, [chatSessions, examSchedules.length, quizzes.length, subjects.length])

  const topSubjects = subjects.slice(0, 4)
  const recentSessions = chatSessions.slice(0, 5)
  const upcomingSchedules = examSchedules.slice(0, 4)
  const availableQuizzes = quizzes.slice(0, 4)

  const handleStartChat = () => {
    navigate('/chat')
  }

  const handleContinueLatest = () => {
    if (!latestSession) {
      navigate('/chat')
      return
    }

    navigate('/chat', { state: { sessionId: latestSession.id } })
  }

  const handleOpenSubjectChat = (subjectId: number) => {
    navigate('/chat', { state: { subjectId } })
  }

  const handleStartQuiz = (quizId: number) => {
    navigate(`/quiz/${quizId}`)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-2xl border border-noir-border bg-noir-card" />
        <div className="grid gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl border border-noir-border bg-noir-card" />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl border border-noir-border bg-noir-card" />
          <div className="h-80 animate-pulse rounded-2xl border border-noir-border bg-noir-card" />
        </div>
      </div>
    )
  }

  return (
    <section className="space-y-6 text-white">
      <div className="rounded-2xl border border-noir-border bg-noir-card p-6 shadow-[0_24px_80px_rgba(0,0,0,0.24)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-noir-muted">
              <Sparkles className="h-3.5 w-3.5" />
              Student Learning Hub
            </p>
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-white lg:text-4xl">
                Chào {displayName}, đây là bảng học tập của bạn.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-noir-muted">
                Tất cả dữ liệu bên dưới được lấy trực tiếp từ backend: môn học được phân quyền, lịch chat gần đây, quiz và lịch thi.
              </p>
            </div>
            <p className="text-sm text-noir-muted">{email || 'Email chưa được cấu hình'}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleStartChat}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-noir-bg transition hover:bg-noir-muted"
            >
              <Plus className="h-4 w-4" />
              Bắt đầu chat
            </button>
            <button
              type="button"
              onClick={handleContinueLatest}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <History className="h-4 w-4" />
              {latestSession ? 'Mở chat gần nhất' : 'Đi tới chat'}
            </button>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon

          return (
            <div key={item.label} className="rounded-2xl border border-noir-border bg-noir-card p-4 transition hover:border-white/20">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-noir-muted">{item.label}</p>
                  <p className="mt-2 text-3xl font-semibold text-white">{item.value}</p>
                  <p className="mt-1 text-xs text-noir-muted">{item.detail}</p>
                </div>
                <div className={`rounded-2xl p-3 ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div id="quizzes" className="rounded-2xl border border-noir-border bg-noir-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Môn học của tôi</h3>
              <p className="mt-1 text-sm text-noir-muted">Chọn môn trước khi chat để vào đúng knowledge base.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-noir-muted">
              {subjects.length} môn
            </span>
          </div>

          <div className="space-y-3">
            {topSubjects.length > 0 ? (
              topSubjects.map((subject) => (
                <div key={subject.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-white">{subject.subject_name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-noir-muted">
                        <span className="rounded-full border border-white/10 bg-black/10 px-2 py-1">{subject.subject_code}</span>
                        {typeof subject.credits === 'number' ? (
                          <span className="rounded-full border border-white/10 bg-black/10 px-2 py-1">{subject.credits} tín chỉ</span>
                        ) : null}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenSubjectChat(subject.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Chat môn này
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Bạn chưa được gán môn học nào.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-noir-border bg-noir-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Lịch chat gần đây</h3>
              <p className="mt-1 text-sm text-noir-muted">Dữ liệu này sẽ tự cập nhật khi xóa lịch sử chat ở Chat UI.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-noir-muted">
              {chatSessions.length} phiên
            </span>
          </div>

          <div className="space-y-3">
            {recentSessions.length > 0 ? (
              recentSessions.map((session) => (
                <div key={session.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-white">{session.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-noir-muted">
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/10 px-2 py-1">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {session.message_count ?? 0} tin nhắn
                        </span>
                        {session.message_count && session.message_count > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/10 px-2 py-1">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(session.last_message_at ?? session.updated_at ?? session.created_at).toLocaleString('vi-VN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/10 px-2 py-1">
                            <Clock className="h-3.5 w-3.5" />
                            Đã xoá lịch sử
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('/chat', { state: { sessionId: session.id } })}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Tiếp tục
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Chưa có lịch sử chat. Hãy bắt đầu một cuộc trò chuyện mới.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-noir-border bg-noir-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Lịch thi sắp tới</h3>
              <p className="mt-1 text-sm text-noir-muted">Lấy trực tiếp từ API hành chính của backend.</p>
            </div>
            <Calendar className="h-5 w-5 text-noir-muted" />
          </div>

          <div className="space-y-3">
            {upcomingSchedules.length > 0 ? (
              upcomingSchedules.map((schedule) => (
                <div key={schedule.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-white">{schedule.title}</p>
                      <div className="mt-2 space-y-1 text-xs text-noir-muted">
                        {schedule.exam_date ? (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(schedule.exam_date).toLocaleDateString('vi-VN', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        ) : null}
                        {schedule.start_time ? (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5" />
                            {schedule.start_time}
                            {schedule.end_time ? ` - ${schedule.end_time}` : ''}
                          </div>
                        ) : null}
                        {schedule.room ? <p>Phòng: {schedule.room}</p> : null}
                      </div>
                    </div>

                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-noir-muted">
                      {schedule.exam_type || 'Exam'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Chưa có lịch thi nào cho bạn.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-noir-border bg-noir-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Quiz khả dụng</h3>
              <p className="mt-1 text-sm text-noir-muted">Làm quiz do giáo viên hoặc hệ thống tạo.</p>
            </div>
            <Award className="h-5 w-5 text-noir-muted" />
          </div>

          <div className="space-y-3">
            {availableQuizzes.length > 0 ? (
              availableQuizzes.map((quiz) => (
                <div key={quiz.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-white">{quiz.title}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-noir-muted">
                        {quiz.subject_name ? <span className="rounded-full border border-white/10 bg-black/10 px-2 py-1">{quiz.subject_name}</span> : null}
                        <span className="rounded-full border border-white/10 bg-black/10 px-2 py-1">{quiz.question_count ?? 0} câu hỏi</span>
                      </div>
                      {quiz.description ? <p className="mt-2 text-sm text-noir-muted">{quiz.description}</p> : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStartQuiz(quiz.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Làm quiz
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Hiện chưa có quiz nào khả dụng.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
        <div className="flex items-start gap-3">
          <TrendingUp className="mt-0.5 h-4 w-4 flex-shrink-0 text-white" />
          <p>
            Mọi thay đổi trong Chat UI như đổi tên, xoá session hoặc xoá message đều phát tín hiệu refresh để dashboard này cập nhật theo backend thật.
          </p>
        </div>
      </div>
    </section>
  )
}
