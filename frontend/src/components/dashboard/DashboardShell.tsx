import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { clearAuthSession, getAuthDisplayName, getAuthRole } from '../../lib/auth'

interface DashboardShellProps {
  title: string
  subtitle: string
  children: ReactNode
  note?: string
  accent?: 'blue' | 'violet' | 'emerald'
}

const roleLabels = {
  ADMIN: 'Admin workspace',
  TEACHER: 'Teacher workspace',
  STUDENT: 'Student workspace',
} as const

const roleStyles = {
  ADMIN: {
    accent: 'from-slate-900 via-slate-950 to-blue-950',
    btnBorder: 'border-sky-400/20',
    btnBg: 'bg-sky-400/10',
    textColor: 'text-sky-100',
    dotColor: 'rgb(56, 189, 248)',
    header: roleLabels.ADMIN,
  },
  TEACHER: {
    accent: 'from-slate-900 via-slate-950 to-violet-950',
    btnBorder: 'border-violet-400/20',
    btnBg: 'bg-violet-400/10',
    textColor: 'text-violet-100',
    dotColor: 'rgb(167, 139, 250)',
    header: roleLabels.TEACHER,
  },
  STUDENT: {
    accent: 'from-slate-900 via-slate-950 to-emerald-950',
    btnBorder: 'border-emerald-400/20',
    btnBg: 'bg-emerald-400/10',
    textColor: 'text-emerald-100',
    dotColor: 'rgb(52, 211, 153)',
    header: roleLabels.STUDENT,
  },
} as const

export function DashboardShell({ title, subtitle, accent: _accent, children, note }: DashboardShellProps) {
  const role = getAuthRole() ?? 'STUDENT'
  const displayName = getAuthDisplayName()
  const styles = roleStyles[role]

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
        className={`relative z-10 mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1720px] flex-col rounded-[2rem] border border-white/[0.08] bg-gradient-to-br ${styles.accent} p-4 shadow-[0_28px_100px_rgba(0,0,0,0.55)] sm:p-6`}
        style={{ boxShadow: '0 28px 100px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)' }}
      >

        {/* ─── Header ─────────────────────────────────────────────── */}
        <header className="flex flex-col gap-5 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            {/* Role + live badges */}
            <div className="flex flex-wrap items-center gap-3">
              <span className={`inline-flex h-9 items-center rounded-full border ${styles.btnBorder} ${styles.btnBg} px-4 text-[11px] font-semibold uppercase tracking-[0.28em] ${styles.textColor} opacity-90`}>
                {styles.header}
              </span>
              <span className={`inline-flex h-9 items-center gap-2 rounded-full border ${styles.btnBorder} ${styles.btnBg} px-3 text-xs font-medium ${styles.textColor}`}>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ backgroundColor: styles.dotColor }} />
                  <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: styles.dotColor }} />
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
              <div className={`hidden items-center gap-2 rounded-full border ${styles.btnBorder} ${styles.btnBg} px-4 py-2 text-sm lg:flex`}>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold">👤</span>
                <span className={styles.textColor}>{displayName}</span>
              </div>
            )}
            <Link
              to="/chat"
              className={`inline-flex h-11 items-center justify-center gap-2 rounded-2xl border ${styles.btnBorder} ${styles.btnBg} px-5 text-sm font-semibold ${styles.textColor} transition hover:bg-white/[0.08]`}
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
