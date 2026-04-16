import {
  IconBook, IconClipboardCheck, IconCalendarEvent, IconMessageChatbot, IconBrain,
  IconClock, IconChevronRight, IconUsers, IconTrophy, IconTarget, IconStar, IconTrendingUp
} from '@tabler/icons-react'

/* ─── Accent color maps ──────────────────────────────────────────── */
const ACCENT = {
  emerald: {
    border: 'border-emerald-400/20',
    bg:     'bg-emerald-400/[0.06]',
    iconBg: 'bg-emerald-400/10 border border-emerald-400/20',
    icon:   'text-emerald-300',
    label:  'text-emerald-400/60',
    badge:  'border border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
    ring:   'from-emerald-500/25 via-teal-500/10 to-transparent',
    gradient: 'text-gradient-emerald',
  },
  sky: {
    border: 'border-sky-400/20',
    bg:     'bg-sky-400/[0.06]',
    iconBg: 'bg-sky-400/10 border border-sky-400/20',
    icon:   'text-sky-300',
    label:  'text-sky-400/60',
    badge:  'border border-sky-400/25 bg-sky-400/10 text-sky-300',
    ring:   'from-sky-500/25 via-cyan-500/10 to-transparent',
    gradient: 'text-gradient-sky',
  },
  violet: {
    border: 'border-violet-400/20',
    bg:     'bg-violet-400/[0.06]',
    iconBg: 'bg-violet-400/10 border border-violet-400/20',
    icon:   'text-violet-300',
    label:  'text-violet-400/60',
    badge:  'border border-violet-400/25 bg-violet-400/10 text-violet-300',
    ring:   'from-violet-500/25 via-purple-500/10 to-transparent',
    gradient: 'text-gradient-violet',
  },
  amber: {
    border: 'border-amber-400/20',
    bg:     'bg-amber-400/[0.06]',
    iconBg: 'bg-amber-400/10 border border-amber-400/20',
    icon:   'text-amber-300',
    label:  'text-amber-400/60',
    badge:  'border border-amber-400/25 bg-amber-400/10 text-amber-300',
    ring:   'from-amber-500/25 via-orange-500/10 to-transparent',
    gradient: 'text-gradient-amber',
  },
} as const

/* ════════════════════════════════════════════════════════════════
   STUDENT METRIC CARD — compact hero stat
   ════════════════════════════════════════════════════════════════ */
interface MetricCardProps {
  label: string
  value: string | number
  sub?: string
  accent?: keyof typeof ACCENT
  icon?: React.ComponentType<{ className?: string }>
  trend?: number  // positive = up, negative = down
}

export function MetricCard({ label, value, sub, accent = 'emerald', icon: Icon, trend }: MetricCardProps) {
  const c = ACCENT[accent]
  return (
    <div className={`glass-card group relative overflow-hidden p-5 ${c.border}`}>
      {/* Subtle gradient ring */}
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${c.ring} opacity-60`} />
      {/* Top-right icon */}
      {Icon && (
        <div className={`relative ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${c.iconBg} ${c.icon}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="relative">
        <p className={`text-[10px] uppercase tracking-[0.28em] ${c.label} font-semibold`}>{label}</p>
        <p className="mt-2 text-[2.1rem] font-black tracking-tight text-white leading-none">{value}</p>
        {sub && <p className="mt-2 text-xs text-white/40">{sub}</p>}
        {trend !== undefined && (
          <div className={`mt-2 flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            <IconTrendingUp className={`h-3.5 w-3.5 ${trend < 0 ? 'rotate-180' : ''}`} />
            {trend >= 0 ? '+' : ''}{trend}%
          </div>
        )}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SUBJECT CARD — enrollment subject display
   ════════════════════════════════════════════════════════════════ */
interface SubjectCardProps {
  code: string
  name: string
  credits: number
  studentCount?: number
  grade?: number | null
  status: string
  onClick?: () => void
}

export function SubjectCard({ code, name, credits, studentCount, grade, status, onClick }: SubjectCardProps) {
  const gradeColor = grade !== null && grade !== undefined
    ? grade >= 8 ? 'emerald' : grade >= 6 ? 'sky' : 'amber'
    : null

  return (
    <button
      type="button"
      onClick={onClick}
      className={`glass-card group w-full cursor-pointer text-left transition-all duration-200 hover:border-white/20 hover:bg-white/[0.05] hover:shadow-[0_20px_60px_rgba(0,0,0,0.3)] active:scale-[0.98] p-5 border border-white/08`}
    >
      {/* Color bar accent */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
            <IconBook className="h-5 w-5 text-emerald-300" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400/70">{code}</span>
            <p className="mt-0.5 text-sm font-bold text-white">{name}</p>
          </div>
        </div>
        <IconChevronRight className="h-5 w-5 text-white/20 transition group-hover:translate-x-1 group-hover:text-white/50" />
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-xs text-white/40">
            <IconBook className="h-3.5 w-3.5" />
            {credits} tín chỉ
          </span>
          {studentCount !== undefined && (
            <span className="flex items-center gap-1 text-xs text-white/40">
              <IconUsers className="h-3.5 w-3.5" />
              {studentCount} SV
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
            status === 'ACTIVE'
              ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
              : 'border-white/15 bg-white/5 text-white/40'
          }`}>
            {status === 'ACTIVE' ? 'Đang học' : status}
          </span>
          {grade !== null && grade !== undefined && (
            <span className={`rounded-full border px-3 py-1 text-xs font-black ${
              gradeColor === 'emerald' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300' :
              gradeColor === 'sky' ? 'border-sky-400/30 bg-sky-400/10 text-sky-300' :
              'border-amber-400/30 bg-amber-400/10 text-amber-300'
            }`}>
              <IconStar className="mr-1 inline h-3 w-3" />
              {grade.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

/* ════════════════════════════════════════════════════════════════
   QUIZ CARD — available quiz to take
   ════════════════════════════════════════════════════════════════ */
interface QuizCardProps {
  title: string
  subjectCode?: string
  questionCount: number
  createdAt: string
  onStart?: () => void
}

export function QuizCard({ title, subjectCode, questionCount, createdAt, onStart }: QuizCardProps) {
  return (
    <div className={`glass-card group transition-all duration-200 hover:border-amber-400/20 hover:bg-amber-400/[0.04] p-5 border border-amber-400/10`}>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10">
            <IconBrain className="h-5 w-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            {subjectCode && <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-400/70">{subjectCode}</span>}
            <p className="mt-0.5 truncate text-sm font-bold text-white">{title}</p>
          </div>
        </div>
        {/* Difficulty badge */}
        <span className="shrink-0 rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
          Trắc nghiệm
        </span>
      </div>

      {/* Meta */}
      <div className="mb-4 flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-xs text-white/40">
          <IconTarget className="h-3.5 w-3.5" />
          {questionCount} câu hỏi
        </span>
        <span className="flex items-center gap-1.5 text-xs text-white/40">
          <IconClock className="h-3.5 w-3.5" />
          {new Date(createdAt).toLocaleDateString('vi-VN')}
        </span>
      </div>

      {/* Action */}
      <button
        type="button"
        onClick={onStart}
        className="w-full rounded-xl border border-amber-400/30 bg-amber-400/10 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-400/20 active:scale-[0.98]"
      >
        Làm quiz ngay
      </button>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SCHEDULE CARD — exam schedule
   ════════════════════════════════════════════════════════════════ */
interface ScheduleCardProps {
  title: string
  examType: 'MIDTERM' | 'FINAL' | 'QUIZ' | string
  examDate: string
  subjectCode?: string
}

export function ScheduleCard({ title, examType, examDate, subjectCode }: ScheduleCardProps) {
  const daysLeft = Math.ceil((new Date(examDate).getTime() - Date.now()) / 86400000)
  const isUrgent = daysLeft <= 3 && daysLeft >= 0

  return (
    <div className={`glass-card flex items-center gap-4 p-4 transition-all duration-200 hover:border-violet-400/20 ${
      isUrgent ? 'border-amber-400/30 bg-amber-400/[0.04]' : 'border-white/08'
    }`}>
      {/* Date block */}
      <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border ${isUrgent ? 'border-amber-400/30 bg-amber-400/10' : 'border-violet-400/20 bg-violet-400/10'}`}>
        <span className={`text-[10px] font-bold uppercase ${isUrgent ? 'text-amber-300' : 'text-violet-300'}`}>
          {new Date(examDate).toLocaleDateString('vi-VN', { month: 'short' })}
        </span>
        <span className={`text-xl font-black leading-none ${isUrgent ? 'text-amber-200' : 'text-violet-200'}`}>
          {new Date(examDate).getDate()}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{title}</p>
        <div className="mt-1 flex items-center gap-2">
          {subjectCode && <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">{subjectCode}</span>}
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
            examType === 'FINAL'
              ? 'border-violet-400/30 bg-violet-400/10 text-violet-300'
              : 'border-sky-400/30 bg-sky-400/10 text-sky-300'
          }`}>{examType}</span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        {daysLeft >= 0 ? (
          <div className={`text-xs font-bold ${isUrgent ? 'text-amber-300' : 'text-emerald-400/70'}`}>
            {daysLeft === 0 ? 'Hôm nay!' : `Còn ${daysLeft} ngày`}
          </div>
        ) : (
          <span className="text-xs text-white/30">Đã thi</span>
        )}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SESSION CARD — chat history
   ════════════════════════════════════════════════════════════════ */
interface SessionCardProps {
  title: string
  subjectId?: number
  createdAt: string
  onClick?: () => void
}

export function SessionCard({ title, createdAt, onClick }: SessionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-card group flex w-full items-center gap-3 p-4 text-left transition-all duration-200 hover:border-sky-400/20 hover:bg-sky-400/[0.03]"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10">
        <IconMessageChatbot className="h-4 w-4 text-sky-300" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-xs text-white/40">{new Date(createdAt).toLocaleString('vi-VN')}</p>
      </div>
      <IconChevronRight className="h-4 w-4 shrink-0 text-white/20 transition group-hover:translate-x-1" />
    </button>
  )
}

/* ════════════════════════════════════════════════════════════════
   GRADE CIRCLE — large circular grade display
   ════════════════════════════════════════════════════════════════ */
interface GradeCircleProps {
  average: number | null
  total: number
  completed: number
}

export function GradeCircle({ average, total, completed }: GradeCircleProps) {
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0
  const gradeColor = average !== null
    ? average >= 8 ? '#34d399' : average >= 6 ? '#38bdf8' : '#fbbf24'
    : '#ffffff'

  const circumference = 2 * Math.PI * 54
  const dash = (pct / 100) * circumference

  return (
    <div className="glass-card relative flex items-center gap-6 p-6">
      {/* SVG circle */}
      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
        <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
          <circle
            cx="60" cy="60" r="54" fill="none"
            stroke={gradeColor}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - dash}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${gradeColor}60)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black leading-none" style={{ color: gradeColor }}>
            {average ?? '—'}
          </span>
          <span className="mt-0.5 text-[10px] text-white/40">/ 10</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-white">Điểm trung bình</p>
        <div className="flex items-center gap-2">
          <IconTrophy className="h-4 w-4 text-amber-400/70" />
          <span className="text-xs text-white/50">Đã hoàn thành {completed}/{total} môn</span>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[10px] text-white/30">{pct}% hoàn thành</span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   QUICK ACTION CARD — interactive action buttons
   ════════════════════════════════════════════════════════════════ */
interface QuickActionProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  description: string
  accent: keyof typeof ACCENT
  onClick?: () => void
  badge?: string
}

export function QuickActionCard({ icon: Icon, label, description, accent, onClick, badge }: QuickActionProps) {
  const c = ACCENT[accent]
  return (
    <button
      type="button"
      onClick={onClick}
      className={`glass-card group flex w-full cursor-pointer items-center gap-4 text-left transition-all duration-200 hover:border-white/20 hover:bg-white/[0.05] p-4`}
    >
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${c.iconBg}`}>
        <Icon className={`h-5 w-5 ${c.icon}`} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-white">{label}</p>
          {badge && <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${c.badge}`}>{badge}</span>}
        </div>
        <p className="mt-0.5 text-xs text-white/40">{description}</p>
      </div>
      <IconChevronRight className="h-4 w-4 shrink-0 text-white/20 transition group-hover:translate-x-1" />
    </button>
  )
}

/* ════════════════════════════════════════════════════════════════
   NAV LINKS — student sidebar navigation
   ════════════════════════════════════════════════════════════════ */
export const studentNavLinks = [
  { label: 'Tổng quan',   to: '/student',          icon: IconTrendingUp,   description: 'Xem điểm & tiến độ học tập' },
  { label: 'Môn học',     to: '/student/subjects',  icon: IconBook,          description: 'Các môn đang theo học' },
  { label: 'Lịch thi',     to: '/student/schedules', icon: IconCalendarEvent, description: 'Lịch thi & sắp xếp phòng' },
  { label: 'Quiz',         to: '/student/quizzes',   icon: IconBrain,         description: 'Làm bài kiểm tra trắc nghiệm' },
  { label: 'Kết quả',      to: '/student/results',   icon: IconTrophy,        description: 'Xem lại điểm số đã đạt được' },
  { label: 'Hỏi đáp',      to: '/chat',             icon: IconMessageChatbot, description: 'Trò chuyện với chatbot AI' },
]