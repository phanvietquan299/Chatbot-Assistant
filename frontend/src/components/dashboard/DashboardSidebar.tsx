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
  ADMIN: 'System Admin',
  TEACHER: 'Teaching Console',
  STUDENT: 'Student Portal',
} as const

function getLinkBadge(label: string) {
  const l = label.toLowerCase()
  if (l.includes('overview')) return 'OV'
  if (l.includes('document') || l.includes('upload')) return 'DO'
  if (l.includes('quiz')) return 'QZ'
  if (l.includes('schedule') || l.includes('exam')) return 'SC'
  if (l.includes('user') || l.includes('student') || l.includes('teacher')) return 'US'
  return '•'
}

// ─── Icons ─────────────────────────────────────────────────────────────────────

function LogoutIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-white/30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

// ─── Component ─────────────────────────────────────────────────────────────────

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
    <aside className="flex h-full w-full flex-col rounded-2xl border border-white/[0.07] bg-[#080d1a]/95 p-4 shadow-2xl backdrop-blur-xl xl:w-[300px] xl:shrink-0">

      {/* Brand Header */}
      <div className="rounded-xl border border-white/[0.06] bg-gradient-to-br from-indigo-500/10 to-purple-500/5 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 font-black text-white shadow-lg shadow-indigo-500/25">
            ED
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-white/30">EduBot</p>
            <h2 className="truncate text-lg font-bold tracking-tight text-white">{title}</h2>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-white/45">{description}</p>
      </div>

      {/* Search */}
      <div className="mt-4">
        <label className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/30">
          <SearchIcon />
          Search
        </label>
        <div className="relative">
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-xl border border-white/[0.07] bg-white/[0.03] pl-9 pr-3.5 text-xs text-white outline-none placeholder:text-white/25 transition-colors focus:border-indigo-500/30 focus:bg-white/[0.05]"
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
            <SearchIcon />
          </span>
        </div>
      </div>

      {/* Stats */}
      {stats && stats.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
            >
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/30">{item.label}</p>
              <p className="mt-1.5 text-xl font-bold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation */}
      <nav className="mt-5 flex flex-col gap-1">
        {links.map((link) => {
          const badge = getLinkBadge(link.label)
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                [
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200',
                  isActive
                    ? 'border border-indigo-500/30 bg-indigo-500/10 text-indigo-200'
                    : 'border border-transparent text-white/40 hover:border-white/[0.07] hover:bg-white/[0.04] hover:text-white/70',
                ].join(' ')
              }
            >
              <span className={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold transition-all duration-200',
                'border-white/[0.07] bg-white/[0.03] text-white/35',
                'group-[.active]:border-indigo-500/30 group-[.active]:bg-indigo-500/15 group-[.active]:text-indigo-300',
              ].join(' ')}>
                {badge}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold">{link.label}</div>
                <div className="mt-0.5 text-[10px] text-white/30">{link.description}</div>
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer: role info + logout */}
      <div className="mt-auto space-y-3 pt-4">
        {footer ? (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">{footer}</div>
        ) : null}

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-[9px] font-bold uppercase tracking-wider text-white/40">
              {role.charAt(0)}
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-white/30">{roleLabels[role as keyof typeof roleLabels]}</p>
              <p className="text-xs font-medium text-white/60">{resolvePostAuthRoute(getAuthRole())}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { clearAuthSession(); window.location.assign('/login') }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] py-2.5 text-xs font-semibold text-white/50 transition-all hover:border-rose-500/25 hover:bg-rose-500/8 hover:text-rose-300"
          >
            <LogoutIcon />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  )
}

export function getDashboardDefaultRoute() {
  return resolvePostAuthRoute(getAuthRole())
}
