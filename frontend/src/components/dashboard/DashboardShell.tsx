import { Link } from 'react-router-dom'
import { clearAuthSession, getAuthRole } from '../../lib/auth'

interface DashboardShellProps {
  title: string
  subtitle: string
  accent: string
  children: React.ReactNode
  note?: string
}

export function DashboardShell({ title, subtitle, accent, children, note }: DashboardShellProps) {
  const role = getAuthRole() ?? 'STUDENT'

  return (
    <div className="min-h-screen bg-[#070707] px-4 py-6 text-white">
      <div className={`mx-auto max-w-7xl rounded-[2rem] border border-white/10 bg-gradient-to-br ${accent} p-4 shadow-[0_24px_90px_rgba(0,0,0,0.45)] sm:p-6`}>
        <div className="rounded-[1.5rem] border border-white/10 bg-black/55 p-5 backdrop-blur-xl sm:p-6">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-white/45">{role} Dashboard</p>
              <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">{subtitle}</p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/chat"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 bg-white/8 px-4 text-sm font-semibold text-white transition hover:bg-white/12"
              >
                Chat
              </Link>
              <button
                type="button"
                onClick={() => {
                  clearAuthSession()
                  window.location.assign('/login')
                }}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/90"
              >
                Logout
              </button>
            </div>
          </div>

          {note ? (
            <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              {note}
            </div>
          ) : null}

          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
