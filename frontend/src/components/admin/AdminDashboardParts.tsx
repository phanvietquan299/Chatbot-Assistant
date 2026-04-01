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
      <path d="M4 5.5h6v6H4z" />
      <path d="M14 5.5h6v3h-6z" />
      <path d="M14 11.5h6v7H14z" />
      <path d="M4 13.5h6v5H4z" />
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
      <path d="M7 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10.5A2 2 0 0 0 16.5 15H7z" />
      <path d="M7 5.5A2 2 0 0 0 5 7.5V18a1 1 0 0 0 1 1h10.5" />
      <path d="M7.5 9h5" />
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

export const adminNavItems = [
  { label: 'Overview', href: '#overview', icon: DashboardIcon },
  { label: 'Users', href: '#users', icon: UsersIcon },
  { label: 'Subjects', href: '#subjects', icon: BookIcon },
  { label: 'Documents', href: '#documents', icon: FileIcon },
  { label: 'Quiz', href: '#quiz', icon: SchoolIcon },
  { label: 'Settings', href: '#settings', icon: SettingsIcon },
] as const

export function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: IconComponent
}) {
  return (
    <div className="rounded-[1.4rem] border border-white/10 bg-white/[0.03] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.32em] text-white/35">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75">
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export function Panel({
  title,
  description,
  children,
  id,
}: {
  title: string
  description: string
  children: ReactNode
  id?: string
}) {
  return (
    <details id={id} className="group rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-5 shadow-[0_14px_45px_rgba(0,0,0,0.18)] backdrop-blur-xl sm:p-6">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <p className="mt-1 text-sm text-white/55">{description}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-white/55 transition group-open:bg-white group-open:text-black">
          Click
        </span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}

export function ActivityRow({ title, meta, tone }: { title: string; meta: string; tone: 'success' | 'warning' | 'info' }) {
  const toneClasses = {
    success: 'bg-emerald-400',
    warning: 'bg-amber-400',
    info: 'bg-sky-400',
  }

  return (
    <div className="flex items-start gap-3 rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <span className={[ 'mt-1 h-2.5 w-2.5 rounded-full', toneClasses[tone] ].join(' ')} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{meta}</p>
      </div>
      <ChevronIcon className="mt-1 h-4 w-4 shrink-0 text-white/25" />
    </div>
  )
}

export function StatusRow({
  title,
  status,
  description,
  tone,
}: {
  title: string
  status: string
  description: string
  tone: 'success' | 'warning' | 'info'
}) {
  const toneClasses = {
    success: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
    warning: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
    info: 'border-sky-400/20 bg-sky-400/10 text-sky-100',
  }

  return (
    <div className="rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">{title}</p>
          <p className="mt-1 text-sm text-white/55">{description}</p>
        </div>
        <span className={[ 'shrink-0 rounded-full border px-3 py-1 text-xs font-medium', toneClasses[tone] ].join(' ')}>
          {status}
        </span>
      </div>
    </div>
  )
}

export function CompactRow({ title, meta }: { title: string; meta: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <div>
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{meta}</p>
      </div>
      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/45">
        Live
      </span>
    </div>
  )
}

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
        'inline-flex h-10 items-center justify-center rounded-2xl px-4 text-sm font-medium transition',
        active ? 'bg-white text-[#050816]' : 'text-white/60 hover:bg-white/8 hover:text-white',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export function ImportModal({
  open,
  importLoading,
  importMessage,
  onClose,
  onSubmit,
  onFileChange,
}: {
  open: boolean
  importLoading: boolean
  importMessage: string
  onClose: () => void
  onSubmit: () => void
  onFileChange: (file: File | null) => void
}) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[1.6rem] border border-white/10 bg-[#08101f] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.32em] text-white/35">Import Excel</p>
            <h2 className="mt-2 text-xl font-semibold text-white">Upload a spreadsheet</h2>
            <p className="mt-1 text-sm text-white/55">Use this modal to import teachers, students, or subject data.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-white/75">Excel file</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
              className="block w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white file:mr-4 file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#050816]"
            />
          </label>

          {importMessage ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white/70">
              {importMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/75 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importLoading}
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {importLoading ? 'Importing...' : 'Start import'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
