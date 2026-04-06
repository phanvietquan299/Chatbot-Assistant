import type { ReactNode, SVGProps, ComponentType } from 'react'
import { ChevronDown, Search } from 'lucide-react'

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

export function ImportModal({
  open,
  importLoading,
  importProgress,
  importMessage,
  onClose,
  onSubmit,
  onFileChange,
}: {
  open: boolean
  importLoading: boolean
  importProgress?: number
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
      <div className="w-full max-w-lg rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Import Excel</p>
            <h2 className="mt-2 text-xl font-bold text-slate-950">Upload a spreadsheet</h2>
            <p className="mt-1 text-sm text-slate-500">Use this modal to import teachers, students, or subject data.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Excel file</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
              className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </label>

          {importLoading && importProgress !== undefined && importProgress > 0 ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-blue-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                  Uploading...
                </span>
                <span>{importProgress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-200"
                  style={{ width: `${importProgress}%` }}
                />
              </div>
            </div>
          ) : importMessage ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              {importMessage}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importLoading}
              className="inline-flex h-11 min-w-[8rem] items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {importLoading ? (
                importProgress !== undefined && importProgress > 0 ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    {importProgress}%
                  </span>
                ) : (
                  'Importing...'
                )
              ) : (
                'Start import'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function SectionCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[1.7rem] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.08)] ${className}`.trim()}>{children}</section>
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'blue',
  icon: Icon,
}: {
  label: string
  value: string | number
  hint: string
  tone?: 'blue' | 'emerald' | 'amber' | 'slate'
  icon: ComponentType<{ className?: string }>
}) {
  const toneStyles = {
    blue: 'from-blue-50 to-blue-100 text-blue-700 border-blue-100',
    emerald: 'from-emerald-50 to-emerald-100 text-emerald-700 border-emerald-100',
    amber: 'from-amber-50 to-amber-100 text-amber-700 border-amber-100',
    slate: 'from-slate-50 to-slate-100 text-slate-700 border-slate-100',
  } as const

  return (
    <div className="rounded-[1.45rem] border border-slate-200 bg-white p-5 shadow-[0_12px_35px_rgba(15,23,42,0.05)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-slate-500">{label}</p>
          <p className="mt-3 text-[2rem] font-black tracking-tight text-slate-950">{value}</p>
          <p className="mt-2 text-sm text-slate-500">{hint}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border bg-gradient-to-br ${toneStyles[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export function AvatarMark({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-xs font-bold text-white shadow-[0_10px_25px_rgba(15,23,42,0.14)]">
      {initials || 'U'}
    </div>
  )
}

export function RoleBadge({ role }: { role: string }) {
  const tone =
    role === 'ADMIN'
      ? 'bg-blue-50 text-blue-700 border-blue-100'
      : role === 'TEACHER'
        ? 'bg-amber-50 text-amber-700 border-amber-100'
        : 'bg-slate-100 text-slate-700 border-slate-200'

  return <span className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-[0.22em] ${tone}`}>{role}</span>
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500'}`}>
      <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {active ? 'Hoạt động' : 'Vô hiệu'}
    </span>
  )
}

export function SearchField({ placeholder = 'Search...', value, onChange }: { placeholder?: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex h-11 min-w-0 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-500 shadow-sm focus-within:border-blue-200 focus-within:bg-white">
      <Search className="h-4 w-4 shrink-0 text-slate-400" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  )
}

export function SortChip({ label }: { label: string }) {
  return (
    <button type="button" className="inline-flex h-11 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-100">
      {label}
      <ChevronDown className="h-4 w-4" />
    </button>
  )
}

export function PaginationControls({
  currentPage,
  pageCount,
  totalItems,
  pageSize,
  onPageChange,
}: {
  currentPage: number
  pageCount: number
  totalItems: number
  pageSize: number
  onPageChange: (page: number) => void
}) {
  const canGoPrevious = currentPage > 1
  const canGoNext = currentPage < pageCount

  if (pageCount <= 1) {
    return (
      <div className="flex items-center justify-between gap-3 text-sm text-slate-500">
        <p>Hiển thị tất cả {totalItems} mục</p>
        <p>1 trang</p>
      </div>
    )
  }

  const startItem = (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, totalItems)

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
      <p>
        Hiển thị {startItem}-{endItem} / {totalItems} mục
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!canGoPrevious}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Trước
        </button>
        <span className="inline-flex h-10 min-w-24 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700">
          {currentPage} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!canGoNext}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Sau
        </button>
      </div>
    </div>
  )
}
