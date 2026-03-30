import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { getAuthRole, resolvePostAuthRoute } from '../../lib/auth'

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
    <aside className="flex h-full w-full flex-col rounded-[1.5rem] border border-white/10 bg-black/50 p-4 backdrop-blur-xl xl:w-80 xl:shrink-0">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-xs uppercase tracking-[0.35em] text-white/40">{role}</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight text-white">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-white/60">{description}</p>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        <label className="mb-2 block text-xs uppercase tracking-[0.25em] text-white/45">Search</label>
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-11 w-full rounded-xl border border-white/10 bg-[#101010] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
        />
      </div>

      <div className="mt-4 grid gap-3">
        {stats?.map((item) => (
          <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.25em] text-white/40">{item.label}</p>
            <p className="mt-2 text-xl font-bold text-white">{item.value}</p>
          </div>
        ))}
      </div>

      <nav className="mt-4 space-y-2">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              [
                'block rounded-2xl border px-4 py-3 transition',
                isActive
                  ? 'border-white/20 bg-white text-black'
                  : 'border-white/10 bg-white/5 text-white hover:bg-white/10',
              ].join(' ')
            }
          >
            <div className="text-sm font-semibold">{link.label}</div>
            <div className="mt-1 text-xs opacity-70">{link.description}</div>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto pt-4">{footer}</div>
    </aside>
  )
}

export function getDashboardDefaultRoute() {
  return resolvePostAuthRoute(getAuthRole())
}
