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
    <div className="relative min-h-screen overflow-hidden bg-[#050816] px-3 py-3 text-white sm:px-4 sm:py-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_34%),radial-gradient(circle_at_top_right,_rgba(99,102,241,0.14),_transparent_30%),radial-gradient(circle_at_50%_110%,_rgba(14,165,233,0.16),_transparent_32%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0,transparent_22%,transparent_78%,rgba(255,255,255,0.02)_100%)]" />
      <div className={`relative mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1680px] flex-col rounded-[2rem] border border-white/10 bg-gradient-to-br ${accent} p-3 shadow-[0_24px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-4`}>
        <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-9 items-center rounded-full border border-white/10 bg-white/5 px-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/55">
                {roleLabels[role as keyof typeof roleLabels]}
              </span>
              <span className="inline-flex h-9 items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 text-xs font-medium text-sky-100/90">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-300/80 text-[9px] font-black text-[#08111f]">
                  LIVE
                </span>
                Live backend data
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">{title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start">
            <div className="hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 lg:flex lg:items-center lg:gap-2">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/20 text-[9px] font-bold text-white/45">
                C
              </span>
              Teacher-ready console
            </div>
            <Link
              to="/chat"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Chat
              <span className="text-xs text-white/70">&gt;</span>
            </Link>
          </div>
        </div>

        {note ? (
          <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            {note}
          </div>
        ) : null}

        <div className="mt-5 min-h-0 flex-1 overflow-hidden">{children}</div>
      </div>
      <button
        type="button"
        onClick={() => {
          clearAuthSession()
          window.location.assign('/login')
        }}
        className="fixed bottom-4 right-4 z-20 inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-[#0f172a]/90 px-4 text-sm font-semibold text-white shadow-[0_12px_40px_rgba(0,0,0,0.35)] transition hover:bg-[#111c33] sm:bottom-6 sm:right-6"
      >
        Logout
      </button>
    </div>
  )
}
