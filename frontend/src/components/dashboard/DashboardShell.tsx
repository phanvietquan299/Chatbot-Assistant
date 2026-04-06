import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { clearAuthSession, getAuthDisplayName, getAuthRole } from '../../lib/auth'
import { Bell, Settings } from 'lucide-react'

type Role = 'ADMIN' | 'TEACHER' | 'STUDENT'

const ROLE_STYLES: Record<Role, {
  accent: string
  header: string
  dotColor: string
  textColor: string
  btnBg: string
  btnBorder: string
}> = {
  ADMIN: {
    accent: 'from-violet-500/20 via-purple-500/10 to-transparent',
    header: 'Admin Console',
    dotColor: '#a78bfa',
    textColor: 'text-violet-200',
    btnBg: 'bg-violet-400/10',
    btnBorder: 'border-violet-400/25',
  },
  TEACHER: {
    accent: 'from-sky-500/20 via-cyan-500/10 to-transparent',
    header: 'Teacher Workspace',
    dotColor: '#38bdf8',
    textColor: 'text-sky-200',
    btnBg: 'bg-sky-400/10',
    btnBorder: 'border-sky-400/25',
  },
  STUDENT: {
    accent: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    header: 'Student Hub',
    dotColor: '#34d399',
    textColor: 'text-emerald-200',
    btnBg: 'bg-emerald-400/10',
    btnBorder: 'border-emerald-400/25',
  },
}

interface DashboardShellProps {
  title: string
  subtitle: string
  children: ReactNode
  note?: string
}

export function DashboardShell({ title, subtitle, children, note }: DashboardShellProps) {
  const role = (getAuthRole() as Role) ?? 'STUDENT'
  const s = ROLE_STYLES[role] ?? ROLE_STYLES.STUDENT
  const displayName = getAuthDisplayName() ?? ''
  const location = useLocation()

  if (role === 'ADMIN') {
    const adminTabs = [
      { label: 'Overview', to: '/admin', active: location.pathname === '/admin' },
      { label: 'Analytics', to: '/admin', active: false },
      { label: 'Reports', to: '/admin', active: false },
    ]

    return (
      <div className="relative min-h-screen overflow-hidden bg-[#e9edf8] px-3 py-3 text-slate-900 sm:px-4 sm:py-4">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at top left, rgba(59,130,246,0.14), transparent 28%), radial-gradient(circle at top right, rgba(148,163,184,0.22), transparent 26%), radial-gradient(circle at 20% 80%, rgba(99,102,241,0.12), transparent 26%)',
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.45)_0,transparent_12%,transparent_88%,rgba(255,255,255,0.22)_100%)]" />

        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1600px] flex-col overflow-visible rounded-[2.25rem] border border-slate-200/80 bg-[#f6f8fd] shadow-[0_30px_100px_rgba(15,23,42,0.18)]">
          <header className="flex flex-col gap-4 border-b border-slate-200 bg-white/85 px-5 py-4 backdrop-blur-xl sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-8">
              <div className="min-w-0">
                <Link to="/admin" className="block text-xl font-bold tracking-tight text-slate-900">
                  Admin Dashboard
                </Link>
              </div>

              <nav className="hidden items-center gap-1 md:flex">
                {adminTabs.map((tab) =>
                  tab.active ? (
                    <NavLink
                      key={tab.label}
                      to={tab.to}
                      className="rounded-full border-b-2 border-blue-600 px-3 py-2 text-sm font-semibold text-blue-600"
                    >
                      {tab.label}
                    </NavLink>
                  ) : (
                    <button
                      key={tab.label}
                      type="button"
                      className="rounded-full px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      {tab.label}
                    </button>
                  ),
                )}
              </nav>
            </div>

            <div className="flex items-center gap-3 self-end lg:self-auto">
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
                aria-label="Settings"
              >
                <Settings className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3 rounded-full px-2 py-1.5">
                <div className="text-right leading-tight">
                  <div className="text-xs font-semibold text-slate-900">Quản trị viên</div>
                  <div className="text-[11px] text-slate-500">Admin</div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-900 text-xs font-bold text-white shadow-sm">
                  {displayName ? displayName.slice(0, 2).toUpperCase() : 'AD'}
                </div>
              </div>
            </div>
          </header>

          {note && (
            <div className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900 sm:px-6">
              {note}
            </div>
          )}

          <div className="min-h-0 flex flex-1 flex-col overflow-visible px-5 py-5 sm:px-6">{children}</div>

        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050816] px-3 py-3 text-white sm:px-5 sm:py-5">
      {/* Atmospheric layers */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at top left, rgba(59,130,246,0.10), transparent 35%),
                       radial-gradient(circle at top right, rgba(99,102,241,0.08), transparent 30%),
                       radial-gradient(circle at bottom 30%, rgba(14,165,233,0.07), transparent 45%)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(180deg,rgba(255,255,255,0.025)_0,transparent_22%,transparent_78%,rgba(255,255,255,0.015)_100%)',
        }}
      />

      {/* Container */}
      <div
        className={`relative z-10 mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1720px] flex-col rounded-[2rem] border border-white/[0.08] bg-gradient-to-br ${s.accent} p-4 shadow-[0_28px_100px_rgba(0,0,0,0.55)] sm:p-6`}
        style={{ boxShadow: '0 28px 100px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)' }}
      >

        {/* ─── Header ─────────────────────────────────────────────── */}
        <header className="flex flex-col gap-5 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            {/* Role + live badges */}
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex h-9 items-center rounded-full border ${s.btnBorder} ${s.btnBg} px-4 text-[11px] font-semibold uppercase tracking-[0.28em] ${s.textColor} opacity-90`}>
                {s.header}
              </span>
              <span className={`inline-flex h-9 items-center gap-2 rounded-full border ${s.btnBorder} ${s.btnBg} px-3 text-xs font-medium ${s.textColor}`}>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ backgroundColor: s.dotColor }} />
                  <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: s.dotColor }} />
                </span>
                Live data
              </span>
            </div>

            {/* Title */}
            <h1 className="mt-4 text-[2.4rem] font-black tracking-tight text-white sm:text-[2.8rem]">{title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/45">{subtitle}</p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:shrink-0">
            {displayName && (
              <div className={`hidden items-center gap-2 rounded-full border ${s.btnBorder} ${s.btnBg} px-4 py-2 text-sm lg:flex`}>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold">👤</span>
                <span className={s.textColor}>{displayName}</span>
              </div>
            )}
            <Link
              to="/chat"
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-2xl border ${s.btnBorder} ${s.btnBg} px-5 text-sm font-semibold ${s.textColor} transition hover:bg-white/[0.08]`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/>
              </svg>
              Chat
            </Link>
            <button
              type="button"
              onClick={() => {
                clearAuthSession()
                window.location.assign('/login')
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/[0.10] bg-white/[0.05] px-5 text-sm font-semibold text-white/55 transition hover:bg-white/[0.10]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Logout
            </button>
          </div>
        </header>

        {/* ─── Note banner ─────────────────────────────────────── */}
        {note && (
          <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            ⚠️ {note}
          </div>
        )}

        {/* ─── Content ───────────────────────────────────────────── */}
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">{children}</div>
      </div>
    </div>
  )
}
