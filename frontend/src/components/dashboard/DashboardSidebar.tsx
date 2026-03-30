import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { clearAuthSession, getAuthRole, resolvePostAuthRoute } from '../../lib/auth'

interface SidebarLink {
  label: string
  to: string
  description: string
}

interface DashboardSidebarProps {
  title: string
  description: string
  links: SidebarLink[]
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  stats?: Array<{ label: string; value: string }>
  footer?: ReactNode
}

const roleLabels = {
  ADMIN: 'System admin',
  TEACHER: 'Teaching console',
  STUDENT: 'Student portal',
} as const

function getLinkBadge(label: string) {
  const normalized = label.toLowerCase()

  if (normalized.includes('overview')) {
    return 'OV'
  }

  if (normalized.includes('document') || normalized.includes('upload')) {
    return 'DO'
  }

  if (normalized.includes('quiz')) {
    return 'QZ'
  }

  if (normalized.includes('schedule') || normalized.includes('exam')) {
    return 'SC'
  }

  if (normalized.includes('user') || normalized.includes('student') || normalized.includes('teacher')) {
    return 'US'
  }

  return '•'
}

export function DashboardSidebar({
  title,
  description,
  links,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  stats,
  footer,
}: DashboardSidebarProps) {
  const role = getAuthRole() ?? 'STUDENT'

  return (
    <aside className="flex h-full w-full flex-col rounded-[1.6rem] border border-white/10 bg-[#0a1020]/85 p-4 shadow-[0_18px_60px_rgba(0,0,0,0.25)] backdrop-blur-xl xl:w-[320px] xl:shrink-0">
      <div className="rounded-[1.35rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.04))] p-4 shadow-[0_10px_40px_rgba(0,0,0,0.15)]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-[#1a2a48] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
            ED
          </div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">EduBot</p>
            <h2 className="truncate text-2xl font-black tracking-tight text-white">{title}</h2>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-white/60">{description}</p>
      </div>

      <div className="mt-4 rounded-[1.35rem] border border-white/10 bg-white/5 p-4">
        <label className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-white/40">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/20 text-[9px] font-bold text-white/45">
            S
          </span>
          Search
        </label>
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-11 w-full rounded-2xl border border-white/10 bg-[#0e1528] px-4 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-white/25"
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {stats?.map((item) => (
          <div key={item.label} className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/35">{item.label}</p>
            <p className="mt-2 text-2xl font-black text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <nav className="mt-4 space-y-2">
        {links.map((link) => {
          const badge = getLinkBadge(link.label)

          return (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              [
                'group block rounded-[1.2rem] border px-4 py-3 transition',
                isActive
                  ? 'border-white/20 bg-white text-black shadow-[0_10px_30px_rgba(255,255,255,0.08)]'
                  : 'border-white/10 bg-white/5 text-white hover:border-white/20 hover:bg-white/10',
              ].join(' ')
            }
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-current/10 bg-black/5 text-current/80 transition group-hover:bg-white/10">
                {badge}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">{link.label}</div>
                <div className="mt-1 text-xs opacity-70">{link.description}</div>
              </div>
            </div>
          </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto pt-4">
        {footer ? <div className="rounded-[1.25rem] border border-white/10 bg-white/5 p-4">{footer}</div> : null}
        <div className="mt-4 rounded-[1.25rem] border border-white/10 bg-[#0e1528] p-4">
          <p className="text-xs uppercase tracking-[0.3em] text-white/35">{roleLabels[role as keyof typeof roleLabels]}</p>
          <p className="mt-2 text-sm font-medium text-white/90">{resolvePostAuthRoute(getAuthRole())}</p>
          <button
            type="button"
            onClick={() => {
              clearAuthSession()
              window.location.assign('/login')
            }}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            OUT
            Logout
          </button>
        </div>
      </div>
    </aside>
  )
}

export function getDashboardDefaultRoute() {
  return resolvePostAuthRoute(getAuthRole())
}
