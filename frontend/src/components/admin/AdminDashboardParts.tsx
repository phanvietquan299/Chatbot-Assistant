import type { ReactNode, SVGProps, ComponentType } from 'react'

export type IconProps = SVGProps<SVGSVGElement>
export type IconComponent = ComponentType<IconProps>

function SvgIcon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      {children}
    </svg>
  )
}

export function DashboardIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="4" rx="1.5" />
      <rect x="14" y="11" width="7" height="10" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </SvgIcon>
  )
}

export function UsersIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="9" cy="8" r="2.5" />
      <circle cx="16.5" cy="9.5" r="2" />
      <path d="M4.5 18.5c.7-2.8 2.7-4.5 4.5-4.5s3.8 1.7 4.5 4.5" />
      <path d="M13.5 18.5c.5-2.1 2-3.4 3.5-3.4 1.2 0 2.4.7 3.1 2" />
    </SvgIcon>
  )
}

export function UserIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="8" r="3" />
      <path d="M5.5 19c.9-3.1 3.4-5 6.5-5s5.6 1.9 6.5 5" />
    </SvgIcon>
  )
}

export function BookIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 6.5C4 5.1 5.1 4 6.5 4H12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6.5A2 2 0 0 1 4 16V6.5Z" />
      <path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5V19a1 1 0 0 1-1 1H14" />
      <path d="M6 10h6M6 13h4" />
    </SvgIcon>
  )
}

export function FileIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M7 4.5h6.5L18 9v10.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1z" />
      <path d="M13.5 4.5V9H18" />
    </SvgIcon>
  )
}

export function SchoolIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M3.5 10 12 5l8.5 5L12 15 3.5 10Z" />
      <path d="M6 11.5V15c0 1.9 2.7 3.5 6 3.5s6-1.6 6-3.5v-3.5" />
      <path d="M19 10.2V15" />
    </SvgIcon>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <circle cx="12" cy="12" r="2.5" />
      <path d="M12 5.5v2" />
      <path d="M12 16.5v2" />
      <path d="M5.5 12h2" />
      <path d="M16.5 12h2" />
      <path d="M7.2 7.2l1.4 1.4" />
      <path d="M15.4 15.4l1.4 1.4" />
      <path d="M16.8 7.2l-1.4 1.4" />
      <path d="M7.2 16.8l1.4-1.4" />
    </SvgIcon>
  )
}

export function ChevronIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M9 6.5 14.5 12 9 17.5" />
    </SvgIcon>
  )
}

export function ChevronRight(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m9 18 6-6-6-6" />
    </SvgIcon>
  )
}

export function MenuIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </SvgIcon>
  )
}

export function UploadIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 16V4.5" />
      <path d="m7.5 8.5 4.5-4 4.5 4" />
      <path d="M5.5 19.5h13" />
    </SvgIcon>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="m6 6 12 12" />
      <path d="m18 6-12 12" />
    </SvgIcon>
  )
}

export function ActivityIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </SvgIcon>
  )
}

export function ShieldIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </SvgIcon>
  )
}

export function DatabaseIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </SvgIcon>
  )
}

export function TrendingUpIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </SvgIcon>
  )
}

export function BellIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </SvgIcon>
  )
}

export const adminNavItems = [
  { label: 'Overview', href: '#overview', icon: DashboardIcon },
  { label: 'Users', href: '#users', icon: UsersIcon },
  { label: 'Subjects', href: '#subjects', icon: BookIcon },
  { label: 'Documents', href: '#documents', icon: FileIcon },
  { label: 'Quiz', href: '#quiz', icon: SchoolIcon },
  { label: 'Settings', href: '#settings', icon: SettingsIcon },
] as const

// ─── Stat Card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: number
  icon: IconComponent
  trend?: string
  trendUp?: boolean
}

const statAccents: Record<string, string> = {
  Users: 'from-indigo-500/20 to-purple-500/10 border-indigo-500/20',
  Teachers: 'from-violet-500/20 to-fuchsia-500/10 border-violet-500/20',
  Students: 'from-blue-500/20 to-cyan-500/10 border-blue-500/20',
  Subjects: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/20',
  Documents: 'from-amber-500/20 to-orange-500/10 border-amber-500/20',
}

const statIconBg: Record<string, string> = {
  Users: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
  Teachers: 'bg-violet-500/15 text-violet-300 border-violet-500/25',
  Students: 'bg-blue-500/15 text-blue-300 border-blue-500/25',
  Subjects: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
  Documents: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
}

export function StatCard({ label, value, icon: Icon, trend, trendUp }: StatCardProps) {
  const accent = statAccents[label] ?? 'from-white/5 to-white/0 border-white/10'
  const iconBg = statIconBg[label] ?? 'bg-white/10 text-white/70 border-white/20'

  return (
    <div className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br ${accent} p-5 shadow-lg backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-xl`}>
      {/* Subtle glow */}
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/5 blur-2xl transition-all duration-500 group-hover:bg-white/8" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value.toLocaleString()}</p>

          {trend ? (
            <div className={`mt-2 flex items-center gap-1 text-xs font-medium ${trendUp ? 'text-emerald-400' : 'text-rose-400'}`}>
              <span className={`inline-block ${trendUp ? 'rotate-0' : 'rotate-180'}`}>
                <TrendingUpIcon className="h-3 w-3" />
              </span>
              {trend}
            </div>
          ) : null}
        </div>

        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

// ─── Section Card ──────────────────────────────────────────────────────────────

interface SectionCardProps {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function SectionCard({ title, description, action, children, className = '' }: SectionCardProps) {
  return (
    <div className={`rounded-2xl border border-white/8 bg-white/[0.02] p-6 shadow-xl backdrop-blur-sm ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.18em] text-white/30">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-white/45">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {children}
    </div>
  )
}

// ─── Activity Row ──────────────────────────────────────────────────────────────

interface ActivityRowProps {
  title: string
  meta: string
  tone: 'success' | 'warning' | 'info' | 'error'
}

const toneConfig = {
  success: { dot: 'bg-emerald-400', border: 'border-emerald-500/15', label: 'Completed' },
  warning: { dot: 'bg-amber-400', border: 'border-amber-500/15', label: 'Pending' },
  info: { dot: 'bg-sky-400', border: 'border-sky-500/15', label: 'Active' },
  error: { dot: 'bg-rose-400', border: 'border-rose-500/15', label: 'Error' },
}

export function ActivityRow({ title, meta, tone }: ActivityRowProps) {
  const config = toneConfig[tone]

  return (
    <div className={`group flex items-start gap-4 rounded-xl border ${config.border} bg-white/[0.015] p-4 transition-all duration-200 hover:bg-white/[0.03]`}>
      <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${config.dot}`} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white/85">{title}</p>
        <p className="mt-0.5 text-xs text-white/40">{meta}</p>
      </div>
      <span className="shrink-0 rounded-full border border-white/8 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-white/35">
        {config.label}
      </span>
    </div>
  )
}

// ─── Status Row ────────────────────────────────────────────────────────────────

interface StatusRowProps {
  label: string
  value: string
  tone: 'success' | 'warning' | 'info' | 'error'
  description?: string
}

const statusTone = {
  success: 'border-emerald-500/20 bg-emerald-500/8 text-emerald-300',
  warning: 'border-amber-500/20 bg-amber-500/8 text-amber-300',
  info: 'border-sky-500/20 bg-sky-500/8 text-sky-300',
  error: 'border-rose-500/20 bg-rose-500/8 text-rose-300',
}

export function StatusRow({ label, value, tone, description }: StatusRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-white/[0.015] px-4 py-3.5 transition-colors">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white/80">{label}</p>
        {description ? <p className="mt-0.5 text-xs text-white/40">{description}</p> : null}
      </div>
      <span className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusTone[tone]}`}>
        {value}
      </span>
    </div>
  )
}

// ─── Compact Row ───────────────────────────────────────────────────────────────

interface CompactRowProps {
  title: string
  meta?: string
  badge?: string
  badgeTone?: 'success' | 'warning' | 'info'
}

export function CompactRow({ title, meta, badge, badgeTone = 'info' }: CompactRowProps) {
  const badgeStyles = {
    success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
    warning: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
    info: 'bg-sky-500/15 text-sky-300 border-sky-500/20',
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-white/[0.015] px-4 py-3 transition-colors hover:bg-white/[0.03]">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white/80">{title}</p>
        {meta ? <p className="mt-0.5 text-xs text-white/40">{meta}</p> : null}
      </div>
      {badge ? (
        <span className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold ${badgeStyles[badgeTone]}`}>
          {badge}
        </span>
      ) : null}
    </div>
  )
}

// ─── Segment Button ────────────────────────────────────────────────────────────

export function SegmentButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex h-9 items-center justify-center rounded-lg px-4 text-xs font-semibold transition-all duration-200',
        active
          ? 'bg-white text-[#060d1f] shadow-sm'
          : 'text-white/45 hover:bg-white/8 hover:text-white/75',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

// ─── Import Modal ──────────────────────────────────────────────────────────────

interface ImportModalProps {
  open: boolean
  importLoading: boolean
  importMessage: string
  onClose: () => void
  onSubmit: () => void
  onFileChange: (file: File | null) => void
}

export function ImportModal({ open, importLoading, importMessage, onClose, onSubmit, onFileChange }: ImportModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#070d1a] p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10">
              <UploadIcon className="h-4 w-4 text-indigo-300" />
            </div>
            <h2 className="mt-3 text-lg font-semibold text-white">Import Data</h2>
            <p className="mt-1 text-sm text-white/45">Upload an Excel spreadsheet to bulk-import records.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          <label className="block">
            <span className="mb-2 block text-xs font-semibold text-white/50 uppercase tracking-wider">Excel File</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
              className="block w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/70 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#060d1f] placeholder:text-white/25"
            />
          </label>

          {importMessage ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
              {importMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importLoading}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-white px-5 text-xs font-semibold text-[#060d1f] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importLoading ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Importing...
                </span>
              ) : (
                'Start Import'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Table Header ──────────────────────────────────────────────────────────────

interface TableHeaderProps {
  title: string
  description?: string
  tabs?: ReactNode
  action?: ReactNode
}

export function TableHeader({ title, description, tabs, action }: TableHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/30">{title}</h2>
        {description ? <p className="mt-1 text-sm text-white/40">{description}</p> : null}
      </div>
      <div className="flex items-center gap-3">
        {tabs}
        {action}
      </div>
    </div>
  )
}

// ─── Data Table ───────────────────────────────────────────────────────────────

interface Column<T> {
  key: keyof T | string
  header: string
  render?: (item: T) => ReactNode
  width?: string
}

interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  empty?: string
  maxRows?: number
}

export function DataTable<T extends Record<string, unknown>>({ data, columns, empty = 'No records found.', maxRows }: DataTableProps<T>) {
  const rows = maxRows ? data.slice(0, maxRows) : data

  return (
    <div className="overflow-hidden rounded-xl border border-white/8">
      <table className="min-w-full text-left">
        <thead>
          <tr className="border-b border-white/8 bg-white/[0.015]">
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35"
                style={col.width ? { width: col.width } : undefined}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((item, i) => (
              <tr key={i} className="border-t border-white/[0.04] transition-colors hover:bg-white/[0.02]">
                {columns.map((col) => (
                  <td key={String(col.key)} className="px-4 py-3.5 text-sm text-white/70">
                    {col.render ? col.render(item) : String(item[col.key as keyof T] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td className="px-4 py-10 text-center text-sm text-white/35" colSpan={columns.length}>
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── Utility ───────────────────────────────────────────────────────────────────

export function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
