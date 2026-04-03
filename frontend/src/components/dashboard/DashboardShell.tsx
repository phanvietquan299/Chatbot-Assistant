import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { clearAuthSession, getAuthRole } from '../../lib/auth'

interface DashboardShellProps {
  title: string
  subtitle: string
  accent: string
  children: ReactNode
  note?: string
}

const roleLabels = {
  ADMIN: 'Admin workspace',
  TEACHER: 'Teacher workspace',
  STUDENT: 'Student workspace',
} as const

export function DashboardShell({ title, subtitle, accent, children, note }: DashboardShellProps) {
  const role = getAuthRole() ?? 'STUDENT'

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#06090f] px-3 py-3 text-white sm:px-4 sm:py-4">

      {/* Background atmosphere */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(99,102,241,0.12),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_90%_80%,rgba(56,189,248,0.07),transparent)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.025)_0,transparent_30%,transparent_70%,rgba(255,255,255,0.015)_100%)]" />
      </div>

      {/* Main container */}
      <div className={`relative mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1680px] flex-col rounded-2xl border border-white/[0.07] bg-gradient-to-br ${accent} p-3 shadow-2xl backdrop-blur-xl sm:p-4`}>

        {/* Top bar */}
        <div className="mb-5 flex flex-col gap-4 border-b border-white/[0.06] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 items-center rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/35">
                {roleLabels[role as keyof typeof roleLabels]}
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/8 px-3 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" />
                Live
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-6 text-white/45">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <div className="hidden items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-2 text-xs text-white/35 lg:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04] text-[9px] font-bold uppercase tracking-wider text-white/40">
                {role.charAt(0)}
              </span>
              Ready for use
            </div>
            <Link
              to="/chat"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.04] px-4 text-sm font-semibold text-white/80 transition-all hover:border-indigo-500/30 hover:bg-indigo-500/10 hover:text-indigo-200"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              Open Chat
            </Link>
          </div>
        </div>

        {/* Note banner */}
        {note ? (
          <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/8 px-4 py-3 text-sm text-amber-200">
            {note}
          </div>
        ) : null}

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
      </div>

      {/* Fixed logout */}
      <button
        type="button"
        onClick={() => { clearAuthSession(); window.location.assign('/login') }}
        className="fixed bottom-4 right-4 z-20 inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.07] bg-[#080d1a]/90 px-4 text-xs font-semibold text-white/50 shadow-xl backdrop-blur-xl transition-all hover:border-rose-500/25 hover:bg-rose-500/8 hover:text-rose-300 sm:bottom-5 sm:right-5"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Sign Out
      </button>
    </div>
  )
}
