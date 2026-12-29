import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Award, BookOpen, Calendar, ChevronRight, Clock, MessageSquare, Plus, Zap } from 'lucide-react'
import { getStudentAcademicInfo, getStudentQuizzes, getStudentSessions, getStudentSubjects } from '../../../services/studentService'
import { getAuthDisplayName } from '../../../shared/lib/auth'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'
import type { StudentAcademicItem, StudentChatSession, StudentQuizItem, StudentSubjectItem } from '../../../services/studentService'
import './student-dashboard.css'

export function StudentDashboardPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const displayName = getAuthDisplayName().split(/\s+/)[0] || 'bạn'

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
    if (loading || !['#courses', '#quizzes'].includes(location.hash)) {
      return
    }

    window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [loading, location.hash])

  const stats = useMemo(() => {
    const activeSubjects = subjects.length
    const availableQuizzes = quizzes.length
    const upcomingExams = examSchedules.length

    return [
      {
        label: 'Môn học',
        value: activeSubjects,
        icon: BookOpen,
      },
      {
        label: 'Cuộc hội thoại',
        value: chatSessions.length,
        icon: MessageSquare,
      },
      {
        label: 'Quiz khả dụng',
        value: availableQuizzes,
        icon: Zap,
      },
      {
        label: 'Lịch thi',
        value: upcomingExams,
        icon: Calendar,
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

  const handleOpenSubjectChat = (subjectId: number) => {
    navigate('/chat', { state: { subjectId } })
  }

  const handleStartQuiz = (quizId: number) => {
    navigate(`/quiz/${quizId}`)
  }

  if (loading) {
    return (
      <div className="student-dashboard">
        <div className="student-dashboard-skeleton student-greeting-skeleton" />
        <div className="student-stats-grid">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="student-dashboard-skeleton student-stat-skeleton" />
          ))}
        </div>
        <div className="student-dashboard-grid">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="student-dashboard-skeleton student-section-skeleton" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <section className="student-dashboard">
      <div className="student-dashboard-intro">
        <div>
          <h2>Chào, {displayName}!</h2>
          <p>Hôm nay bạn muốn học gì?</p>
        </div>
        <button type="button" onClick={handleStartChat} className="student-primary-action">
          <Plus aria-hidden="true" />
          Bắt đầu chat
        </button>
      </div>

      {error ? (
        <div className="student-dashboard-error" role="status">
          {error}
        </div>
      ) : null}

      <div className="student-stats-grid">
        {stats.map((item) => {
          const Icon = item.icon

          return (
            <div key={item.label} className="student-stat-card">
              <div className="student-stat-heading">
                <p>{item.label}</p>
                <Icon aria-hidden="true" />
              </div>
              <p className="student-stat-value">{item.value}</p>
            </div>
          )
        })}
      </div>

      <div className="student-dashboard-grid">
        <section id="courses" className="student-dashboard-section">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Môn học của tôi</h3>
            </div>
          </div>

          <div className="student-dashboard-list space-y-3">
            {topSubjects.length > 0 ? (
              topSubjects.map((subject) => (
                <div key={subject.id} className="student-dashboard-list-item rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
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
                      className="student-text-action inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Chat môn này
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="student-dashboard-empty rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Bạn chưa được gán môn học nào.
              </div>
            )}
          </div>
        </section>

        <section className="student-dashboard-section">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Chat gần đây</h3>
            </div>
          </div>

          <div className="student-dashboard-list space-y-3">
            {recentSessions.length > 0 ? (
              recentSessions.map((session) => (
                <div key={session.id} className="student-dashboard-list-item rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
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
                      className="student-text-action inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Tiếp tục
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="student-dashboard-empty rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Chưa có lịch sử chat. Hãy bắt đầu một cuộc trò chuyện mới.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="student-dashboard-grid">
        <section className="student-dashboard-section">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Lịch thi sắp tới</h3>
            </div>
            <Calendar className="student-section-icon h-5 w-5 text-noir-muted" />
          </div>

          <div className="student-dashboard-list space-y-3">
            {upcomingSchedules.length > 0 ? (
              upcomingSchedules.map((schedule) => (
                <div key={schedule.id} className="student-dashboard-list-item rounded-2xl border border-white/10 bg-white/[0.03] p-4">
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

                    <span className="student-item-label rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-noir-muted">
                      {schedule.exam_type || 'Exam'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="student-dashboard-empty rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Chưa có lịch thi sắp tới.
              </div>
            )}
          </div>
        </section>

        <section id="quizzes" className="student-dashboard-section">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">Quiz khả dụng</h3>
            </div>
            <Award className="student-section-icon h-5 w-5 text-noir-muted" />
          </div>

          <div className="student-dashboard-list space-y-3">
            {availableQuizzes.length > 0 ? (
              availableQuizzes.map((quiz) => (
                <div key={quiz.id} className="student-dashboard-list-item rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20 hover:bg-white/[0.05]">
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
                      className="student-text-action inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-noir-bg transition hover:bg-noir-muted"
                    >
                      Làm quiz
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="student-dashboard-empty rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-noir-muted">
                Hiện chưa có quiz nào khả dụng.
              </div>
            )}
          </div>
        </section>
      </div>

    </section>
  )
}
