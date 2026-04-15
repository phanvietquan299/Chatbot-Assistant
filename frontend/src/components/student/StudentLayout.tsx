import { useEffect, useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  IconBook, IconCalendarEvent, IconBrain, IconTrophy, IconMessageChatbot,
  IconTrendingUp, IconChevronRight, IconSearch, IconLogout
} from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { DashboardShell } from '../dashboard/DashboardShell'
import { clearAuthSession, getAuthDisplayName, getAuthRole, hasAuthToken, resolvePostAuthRoute } from '../../lib/auth'

const STUDENT_NAV = [
  { label: 'Tổng quan',    to: '/student',          icon: IconTrendingUp,    accent: 'emerald', description: 'Xem điểm & tiến độ' },
  { label: 'Môn học',      to: '/student/subjects',  icon: IconBook,           accent: 'sky',     description: 'Các môn đang theo học' },
  { label: 'Lịch thi',     to: '/student/schedules', icon: IconCalendarEvent,  accent: 'violet',  description: 'Lịch thi & phòng' },
  { label: 'Quiz',         to: '/student/quizzes',   icon: IconBrain,          accent: 'amber',   description: 'Làm bài kiểm tra' },
  { label: 'Kết quả',      to: '/student/results',   icon: IconTrophy,         accent: 'emerald', description: 'Xem lại điểm đã đạt' },
  { label: 'Hỏi đáp',      to: '/chat',             icon: IconMessageChatbot,  accent: 'sky',     description: 'Chat với AI chatbot' },
]

const BADGE_MAP: Record<string, string> = {
  'Tổng quan': 'OV', 'Môn học': 'MH', 'Lịch thi': 'LT',
  'Quiz': 'QZ', 'Kết quả': 'KQ', 'Hỏi đáp': 'HD',
}

const ACCENT_STYLES: Record<string, { border: string; bg: string; icon: string; label: string }> = {
  emerald: { border: 'border-emerald-400/20', bg: 'bg-emerald-400/10', icon: 'text-emerald-300', label: 'text-emerald-400/70' },
  sky:     { border: 'border-sky-400/20',    bg: 'bg-sky-400/10',    icon: 'text-sky-300',    label: 'text-sky-400/70' },
  violet:  { border: 'border-violet-400/20', bg: 'bg-violet-400/10', icon: 'text-violet-300', label: 'text-violet-400/70' },
  amber:   { border: 'border-amber-400/20',   bg: 'bg-amber-400/10',  icon: 'text-amber-300',  label: 'text-amber-400/70' },
}

export function StudentLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const displayName = getAuthDisplayName() ?? ''
  const role = getAuthRole()

  useEffect(() => {
    if (!hasAuthToken()) {
      navigate('/login', { replace: true })
    } else if (role && role !== 'STUDENT') {
      navigate(resolvePostAuthRoute(role), { replace: true })
    }
  }, [navigate, role])

  const isActive = (to: string) => {
    if (to === '/student') return location.pathname === '/student'
    return location.pathname.startsWith(to)
  }

  return (
    <DashboardShell
      title="Student Portal"
      subtitle="Chào mừng bạn quay trở lại! Theo dõi tiến độ học tập, làm quiz và xem kết quả."
    >
      <div className="grid gap-6 lg:grid-cols-[260px_1fr] xl:grid-cols-[280px_1fr]">

        {/* ── Left Sidebar Navigation ─────────────────────────── */}
        <aside className="flex flex-col gap-3 rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl">
          {/* User profile mini */}
          <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-sm font-black text-emerald-300">
                {displayName ? displayName.slice(0, 2).toUpperCase() : 'SV'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{displayName || 'Sinh viên'}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-400/70">
                  <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Sinh viên
                </p>
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="rounded-[1.1rem] border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex items-center gap-2">
              <IconSearch className="h-4 w-4 text-white/30" />
              <input
                placeholder="Tìm kiếm..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-2">
            {STUDENT_NAV.map((item) => {
              const active = isActive(item.to)
              const s = ACCENT_STYLES[item.accent]
              const Icon = item.icon

              if (item.to === '/chat') {
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 rounded-[1.1rem] border px-4 py-3 transition-all duration-200 ${
                      active
                        ? `${s.border} ${s.bg} border-white/20`
                        : 'border-white/10 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${active ? s.bg : 'bg-white/5'}`}>
                      <Icon className={`h-4 w-4 ${active ? s.icon : 'text-white/40'}`} />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${active ? 'text-white' : 'text-white/70'}`}>{item.label}</p>
                      <p className="mt-0.5 truncate text-[10px] text-white/35">{item.description}</p>
                    </div>
                    <IconChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-white/20" />
                  </Link>
                )
              }

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 rounded-[1.1rem] border px-4 py-3 transition-all duration-200 ${
                    active
                      ? `${s.border} ${s.bg} border-white/20`
                      : 'border-white/10 bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${active ? s.bg : 'bg-white/5'}`}>
                    <Icon className={`h-4 w-4 ${active ? s.icon : 'text-white/40'}`} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${active ? 'text-white' : 'text-white/70'}`}>{item.label}</p>
                    <p className="mt-0.5 truncate text-[10px] text-white/35">{item.description}</p>
                  </div>
                  <span className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${s.label}`}>
                    {BADGE_MAP[item.label] ?? '•'}
                  </span>
                </Link>
              )
            })}
          </nav>

          {/* Logout */}
          <button
            type="button"
            onClick={() => { clearAuthSession(); window.location.assign('/login') }}
            className="mt-2 flex items-center gap-3 rounded-[1.1rem] border border-red-400/15 bg-red-400/5 px-4 py-3 text-sm font-semibold text-red-300/70 transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300"
          >
            <IconLogout className="h-4 w-4" />
            Đăng xuất
          </button>
        </aside>

        {/* ── Page content ─────────────────────────────────────── */}
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </DashboardShell>
  )
}
