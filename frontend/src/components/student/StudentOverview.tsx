import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  IconBook, IconCalendarEvent, IconBrain, IconTrophy, IconMessageChatbot,
  IconTrendingUp, IconChevronRight, IconClock, IconTarget, IconStar
} from '@tabler/icons-react'
import { apiGet } from '../../lib/dashboardApi'

/* ─── Types ─────────────────────────────────────────────────────── */
interface SubjectItem {
  id: number; subject_code: string; subject_name: string; credits: number; active_students_count?: number
}
interface EnrollmentItem {
  id: number; subject: number; student: number; status: string; grade: number | null
}
interface ScheduleItem {
  id: number; subject: number; title: string; exam_type: string; exam_date: string
}
interface QuizItem {
  id: number; subject: number; title: string; question_count?: number; created_at: string
}
interface SessionItem {
  id: number; subject: number; title: string; created_at: string
}

/* ─── Fallbacks ─────────────────────────────────────────────────── */
const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Nhập môn Khoa học Máy tính', credits: 3, active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'AI Ứng dụng', credits: 4, active_students_count: 12 },
  { id: 3, subject_code: 'DB301', subject_name: 'Cơ sở dữ liệu', credits: 3, active_students_count: 22 },
]
const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, student: 3, status: 'ACTIVE', grade: null },
  { id: 2, subject: 2, student: 3, status: 'ACTIVE', grade: 8.5 },
  { id: 3, subject: 3, student: 3, status: 'ACTIVE', grade: 7.2 },
]
const fallbackSchedules: ScheduleItem[] = [
  { id: 1, subject: 1, title: 'Giữa kỳ CS101', exam_type: 'MIDTERM', exam_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0] },
  { id: 2, subject: 2, title: 'Cuối kỳ AI201', exam_type: 'FINAL', exam_date: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0] },
  { id: 3, subject: 3, title: 'Giữa kỳ DB301', exam_type: 'MIDTERM', exam_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0] },
]
const fallbackQuizzes: QuizItem[] = [
  { id: 1, subject: 1, title: 'Ôn tập Chương 1', question_count: 10, created_at: new Date().toISOString() },
  { id: 2, subject: 2, title: 'Bài tập Machine Learning', question_count: 15, created_at: new Date().toISOString() },
  { id: 3, subject: 3, title: 'Kiểm tra SQL', question_count: 8, created_at: new Date().toISOString() },
]
const fallbackSessions: SessionItem[] = [
  { id: 1, subject: 1, title: 'Hỏi về thuật toán sắp xếp', created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 2, subject: 2, title: 'Giải thích RAG system', created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
]

/* ─── Grade helpers ──────────────────────────────────────────────── */
function getGradeColor(grade: number | null) {
  if (grade === null) return 'text-sky-300'
  if (grade >= 8) return 'text-emerald-300'
  if (grade >= 6) return 'text-sky-300'
  return 'text-amber-300'
}

/* ─── Overview Page ─────────────────────────────────────────────── */
export function StudentOverview() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [quizzes, setQuizzes] = useState<QuizItem[]>([])
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
      apiGet<QuizItem[]>('/chat/quizzes/'),
      apiGet<SessionItem[]>('/chat/sessions/'),
    ]).then(([sr, er, scr, qr, sessr]) => {
      setSubjects(sr.data ?? fallbackSubjects)
      setEnrollments(er.data ?? fallbackEnrollments)
      setSchedules(scr.data ?? fallbackSchedules)
      setQuizzes(qr.data ?? fallbackQuizzes)
      setSessions(sessr.data ?? fallbackSessions)
      setLoaded(true)
    })
  }, [])

  const gradeAvg = useMemo(() => {
    const graded = enrollments.filter(e => e.grade !== null)
    if (!graded.length) return null
    return (graded.reduce((s, e) => s + (e.grade ?? 0), 0) / graded.length).toFixed(1)
  }, [enrollments])

  const pct = enrollments.length > 0 ? Math.round((enrollments.filter(e => e.grade !== null).length / enrollments.length) * 100) : 0
  const circumference = 2 * Math.PI * 52
  const dash = (pct / 100) * circumference

  const upcoming = schedules
    .filter(s => new Date(s.exam_date) >= new Date())
    .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())
    .slice(0, 3)

  const recentSessions = [...sessions].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 4)

  return (
    <div className="space-y-5">

      {/* ── Hero: Grade circle + quick stats ────────────────── */}
      <div className="glass-card flex flex-col gap-4 p-6 lg:flex-row lg:items-center">
        {/* SVG grade circle */}
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="7" />
            <circle cx="60" cy="60" r="52" fill="none"
              stroke={gradeAvg && parseFloat(gradeAvg) >= 8 ? '#34d399' : gradeAvg && parseFloat(gradeAvg) >= 6 ? '#38bdf8' : '#fbbf24'}
              strokeWidth="7"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - dash}
              strokeLinecap="round"
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-black leading-none ${gradeAvg ? getGradeColor(parseFloat(gradeAvg)) : 'text-white/40'}`}>
              {gradeAvg ?? '—'}
            </span>
            <span className="text-[9px] text-white/40">ĐTB</span>
          </div>
        </div>

        <div className="flex-1">
          <p className="text-lg font-bold text-white">Chào mừng bạn quay trở lại!</p>
          <p className="mt-1 text-sm text-white/45">
            {gradeAvg
              ? `Điểm trung bình hiện tại của bạn là ${gradeAvg}/10 — đang tiến bộ tốt!`
              : 'Bạn chưa có điểm nào. Hoàn thành các bài kiểm tra để xem điểm số.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link to="/student/subjects" className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/20">
              <IconBook className="h-4 w-4" /> Môn học
            </Link>
            <Link to="/student/quizzes" className="inline-flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/20">
              <IconBrain className="h-4 w-4" /> Làm Quiz
            </Link>
            <Link to="/chat" className="inline-flex items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/20">
              <IconMessageChatbot className="h-4 w-4" /> Hỏi AI
            </Link>
          </div>
        </div>

        {/* Progress bar */}
        <div className="shrink-0 lg:w-48">
          <div className="flex items-center justify-between text-xs text-white/40">
            <span>Tiến độ học tập</span>
            <span>{pct}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-1000" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-white/30">{enrollments.filter(e => e.grade !== null).length}/{enrollments.length} môn đã có điểm</p>
        </div>
      </div>

      {/* ── Metric row ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Môn học',    value: subjects.length,  icon: IconBook,           accent: 'emerald' },
          { label: 'Lịch thi',   value: schedules.length,  icon: IconCalendarEvent,  accent: 'violet' },
          { label: 'Quiz',       value: quizzes.length,     icon: IconBrain,         accent: 'amber' },
          { label: 'Phiên chat', value: sessions.length,    icon: IconMessageChatbot, accent: 'sky' },
        ].map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className={`glass-card flex items-center gap-3 p-4 border-${accent === 'emerald' ? 'emerald' : accent === 'amber' ? 'amber' : 'violet'}-400/10`}>
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-${accent === 'emerald' ? 'emerald' : accent === 'amber' ? 'amber' : accent === 'violet' ? 'violet' : 'sky'}-400/20 bg-${accent === 'emerald' ? 'emerald' : accent === 'amber' ? 'amber' : accent === 'violet' ? 'violet' : 'sky'}-400/10`}>
              <Icon className={`h-5 w-5 text-${accent === 'emerald' ? 'emerald' : accent === 'amber' ? 'amber' : accent === 'violet' ? 'violet' : 'sky'}-300`} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
              <p className="mt-1 text-xl font-black text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">

        {/* ── Lịch thi sắp tới ────────────────────────────────── */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/10">
                <IconCalendarEvent className="h-4 w-4 text-violet-300" />
              </div>
              <p className="text-sm font-bold text-white">Lịch thi sắp tới</p>
            </div>
            <Link to="/student/schedules" className="flex items-center gap-1 text-xs text-white/40 transition hover:text-white/70">
              Xem tất cả <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {upcoming.length > 0 ? upcoming.map(s => {
              const daysLeft = Math.ceil((new Date(s.exam_date).getTime() - Date.now()) / 86400000)
              return (
                <div key={s.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]">
                  <div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border ${daysLeft <= 3 ? 'border-amber-400/30 bg-amber-400/10' : 'border-violet-400/20 bg-violet-400/10'}`}>
                    <span className={`text-[10px] font-bold uppercase ${daysLeft <= 3 ? 'text-amber-300' : 'text-violet-300'}`}>
                      {new Date(s.exam_date).toLocaleDateString('vi-VN', { month: 'short' })}
                    </span>
                    <span className={`text-lg font-black leading-none ${daysLeft <= 3 ? 'text-amber-200' : 'text-violet-200'}`}>
                      {new Date(s.exam_date).getDate()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{s.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${s.exam_type === 'FINAL' ? 'border-violet-400/30 bg-violet-400/10 text-violet-300' : 'border-sky-400/30 bg-sky-400/10 text-sky-300'}`}>
                        {s.exam_type}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`text-xs font-bold ${daysLeft <= 3 ? 'text-amber-300' : 'text-emerald-400/70'}`}>
                      {daysLeft === 0 ? 'Hôm nay!' : daysLeft > 0 ? `Còn ${daysLeft} ngày` : 'Đã thi'}
                    </span>
                  </div>
                </div>
              )
            }) : (
              <div className="px-5 py-8 text-center text-xs text-white/30">Không có lịch thi sắp tới</div>
            )}
          </div>
        </div>

        {/* ── Quiz gần đây ──────────────────────────────────── */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10">
                <IconBrain className="h-4 w-4 text-amber-300" />
              </div>
              <p className="text-sm font-bold text-white">Quiz khả dụng</p>
            </div>
            <Link to="/student/quizzes" className="flex items-center gap-1 text-xs text-white/40 transition hover:text-white/70">
              Xem tất cả <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {quizzes.slice(0, 4).map(qq => (
              <div key={qq.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10">
                  <IconTarget className="h-4 w-4 text-amber-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{qq.title}</p>
                  <p className="mt-0.5 text-xs text-white/40">{qq.question_count ?? 0} câu hỏi</p>
                </div>
                <Link
                  to="/student/quizzes"
                  className="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
                >
                  Làm ngay
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* ── Recent chat sessions ────────────────────────────── */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10">
                <IconMessageChatbot className="h-4 w-4 text-sky-300" />
              </div>
              <p className="text-sm font-bold text-white">Phiên hỏi đáp gần đây</p>
            </div>
            <Link to="/chat" className="flex items-center gap-1 text-xs text-white/40 transition hover:text-white/70">
              Mở chat <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {recentSessions.map(ss => (
              <div key={ss.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10">
                  <IconMessageChatbot className="h-4 w-4 text-sky-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{ss.title}</p>
                  <p className="mt-0.5 text-xs text-white/40">{new Date(ss.created_at).toLocaleString('vi-VN')}</p>
                </div>
                <IconChevronRight className="h-4 w-4 shrink-0 text-white/20" />
              </div>
            ))}
          </div>
        </div>

        {/* ── Subjects quick view ────────────────────────────── */}
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
                <IconBook className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="text-sm font-bold text-white">Môn học của tôi</p>
            </div>
            <Link to="/student/subjects" className="flex items-center gap-1 text-xs text-white/40 transition hover:text-white/70">
              Xem tất cả <IconChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {enrollments.map(e => {
              const subject = subjects.find(s => s.id === e.subject)
              return (
                <div key={e.id} className="flex items-center gap-4 px-5 py-4 transition hover:bg-white/[0.02]">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
                    <IconBook className="h-4 w-4 text-emerald-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{subject?.subject_name ?? `Môn #${e.subject}`}</p>
                    <p className="mt-0.5 text-xs text-white/40">{subject?.subject_code} · {subject?.credits} tín chỉ</p>
                  </div>
                  <span className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${e.grade !== null ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' : 'border-sky-400/30 bg-sky-400/10 text-sky-300'}`}>
                    {e.grade !== null ? <><IconStar className="h-3 w-3" />{e.grade.toFixed(1)}</> : 'Đang học'}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

      </div>
    </div>
  )
}
