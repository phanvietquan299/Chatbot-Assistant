import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { clearAuthSession, getAuthRole, resolvePostAuthRoute } from '../../lib/auth'

interface SidebarLink {
  label: string
  to: string
  description: string
  exact?: boolean
}

type RoleType = 'ADMIN' | 'TEACHER' | 'STUDENT'

interface DashboardSidebarProps {
  title: string
  description: string
  links: SidebarLink[]
  role?: RoleType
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
  role,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  stats,
  footer,
}: DashboardSidebarProps) {
  const currentRole = (role ?? getAuthRole() ?? 'STUDENT') as RoleType
  const visibleLinks = currentRole === 'TEACHER'
    ? links.filter((link) => {
      const normalized = link.label.trim().toLowerCase()
      return ![
        'quản lý hệ thống',
        'docker logs',
        'cấu hình model ai',
        'system management',
        'ai config',
      ].includes(normalized)
    })
    : links

  return (
    <aside className="flex h-full w-full flex-col rounded-[1.7rem] border border-slate-200 bg-white p-4 shadow-[0_16px_50px_rgba(15,23,42,0.08)] xl:w-[300px] xl:shrink-0">

      {/* Brand Header */}
      <div className="rounded-[1.4rem] border border-blue-100 bg-gradient-to-br from-blue-50 to-slate-50 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 font-black text-white shadow-lg shadow-blue-500/25">
            ED
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-blue-600/60">EduBot</p>
            <h2 className="truncate text-lg font-bold tracking-tight text-slate-950">{title}</h2>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">{description}</p>
      </div>

      {/* Search */}
      <div className="mt-4">
        <label className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-400">
          <SearchIcon />
          Search
        </label>
        <div className="relative">
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 text-xs text-slate-700 outline-none placeholder:text-slate-400 transition-colors focus:border-blue-400 focus:bg-white"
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
              className="rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-400">{item.label}</p>
              <p className="mt-1.5 text-xl font-bold text-slate-950">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation */}
      <nav className="mt-5 flex flex-col gap-1">
        {visibleLinks.map((link) => {
          const badge = getLinkBadge(link.label)
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.exact}
              className={({ isActive }) =>
                [
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200',
                  isActive
                    ? 'border border-blue-200 bg-blue-50 text-blue-700'
                    : 'border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900',
                ].join(' ')
              }
            >
              <span className={[
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[10px] font-bold transition-all duration-200',
                'border-slate-200 bg-white text-slate-400',
                'group-[.active]:border-blue-200 group-[.active]:bg-blue-50 group-[.active]:text-blue-600',
              ].join(' ')}>
                {badge}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold">{link.label}</div>
                <div className="mt-0.5 text-[10px] text-slate-400">{link.description}</div>
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer: role info + logout */}
      <div className="mt-auto space-y-3 pt-4">
        {footer ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">{footer}</div>
        ) : null}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[9px] font-bold uppercase tracking-wider text-slate-500">
              {currentRole.charAt(0)}
            </div>
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-slate-400">{roleLabels[currentRole]}</p>
              <p className="text-xs font-medium text-slate-600">{resolvePostAuthRoute(getAuthRole())}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { clearAuthSession(); window.location.assign('/login') }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-semibold text-slate-600 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogoutIcon />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  )
}

