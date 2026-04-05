import type { ReactNode } from 'react'
import {
  LayoutDashboard,
  Users,
  UserRound,
  BookOpen,
  FileText,
  GraduationCap,
  Settings,
  ChevronDown,
  Menu,
  Upload,
  X,
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
  FileSpreadsheet,
  Filter,
  Save,
  Search,
  Check,
  AlertCircle,
  Loader2,
  Download,
  ClipboardList,
  Layers,
  UserCog,
  BookMarked,
  DownloadCloud,
  Eye,
  EyeOff,
  UserPlus,
  UserCheck,
  BookUser,
  FileUp,
  FilePlus,
  BookOpenText,
  CirclePlus,
  RefreshCw,
  ChevronLeft,
  UserX,
  Shield,
  GraduationCap as GraduationCapIcon,
  PanelLeftOpen,
  PanelLeftClose,
  FolderOpen,
  Paperclip,
  Play,
  ListChecks,
  BarChart3,
  LogOut,
} from 'lucide-react'

export { LayoutDashboard as DashboardIcon } from 'lucide-react'
export { Users as UsersIcon } from 'lucide-react'
export { UserRound as UserIcon } from 'lucide-react'
export { BookOpen as BookIcon } from 'lucide-react'
export { FileText as FileIcon } from 'lucide-react'
export { GraduationCap as SchoolIcon } from 'lucide-react'
export { Settings as SettingsIcon } from 'lucide-react'
export { ChevronRight as ChevronIcon } from 'lucide-react'
export { ChevronLeft as ChevronLeftIcon } from 'lucide-react'
export { Menu as MenuIcon } from 'lucide-react'
export { Upload as UploadIcon } from 'lucide-react'
export { X as CloseIcon } from 'lucide-react'
export {
  Plus, Pencil, Trash2, FileSpreadsheet, Filter, Save, Search, Check,
  AlertCircle, Loader2, Download, ClipboardList, Layers, UserCog, BookMarked,
  DownloadCloud, Eye, EyeOff, UserPlus, UserCheck, BookUser, FileUp, FilePlus,
  BookOpenText, CirclePlus, RefreshCw, UserX, Shield, GraduationCapIcon,
  PanelLeftOpen, PanelLeftClose, FolderOpen, Paperclip, Play, ListChecks, BarChart3,
  LogOut,
}

export const adminNavItems = [
  { label: 'Overview', href: '#overview', icon: LayoutDashboard },
  { label: 'Users', href: '#users', icon: Users },
  { label: 'Subjects', href: '#subjects', icon: BookOpen },
  { label: 'Membership', href: '#membership', icon: UserCog },
  { label: 'Documents', href: '#documents', icon: FileText },
  { label: 'Quiz', href: '#quiz', icon: ClipboardList },
  { label: 'Settings', href: '#settings', icon: Settings },
] as const

export function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: React.ComponentType<{ className?: string }>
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
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-white/25" />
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

export function CompactRow({ title, meta, action }: { title: string; meta: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[1.25rem] border border-white/10 bg-black/15 p-4">
      <div>
        <p className="text-sm font-medium text-white">{title}</p>
        <p className="mt-1 text-sm text-white/55">{meta}</p>
      </div>
      {action ?? (
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/45">
          Live
        </span>
      )}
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

export function Badge({ children, variant = 'default' }: { children: ReactNode; variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' }) {
  const classes = {
    default: 'border-white/10 bg-white/5 text-white/55',
    success: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
    warning: 'border-amber-400/20 bg-amber-400/10 text-amber-100',
    danger: 'border-red-400/20 bg-red-400/10 text-red-100',
    info: 'border-sky-400/20 bg-sky-400/10 text-sky-100',
  }

  return (
    <span className={['shrink-0 rounded-full border px-3 py-1 text-xs font-medium', classes[variant]].join(' ')}>
      {children}
    </span>
  )
}

export function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required,
  error,
  options,
  multiple,
  accept,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  required?: boolean
  error?: string
  options?: { value: string; label: string }[]
  multiple?: boolean
  accept?: string
}) {
  if (options) {
    return (
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-white/75">
          {label} {required && <span className="text-red-400">*</span>}
        </label>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none focus:border-white/25"
        >
          <option value="">-- Select --</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        {error ? <p className="text-xs text-red-400">{error}</p> : null}
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-white/75">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {multiple ? (
        <input
          type="file"
          accept={accept}
          onChange={(e) => onChange(e.target.files?.[0]?.name ?? '')}
          className="block w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white file:mr-4 file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#050816]"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/25"
        />
      )}
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
    </div>
  )
}

export function FormActions({
  loading,
  onCancel,
  submitLabel,
}: {
  loading: boolean
  onCancel: () => void
  submitLabel?: string
}) {
  return (
    <div className="flex items-center justify-end gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/75 transition hover:bg-white/10"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? 'Saving...' : (submitLabel ?? 'Save')}
      </button>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  message,
  loading,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-1 h-5 w-5 shrink-0 text-amber-400" />
          <div className="flex-1">
            <p className="text-lg font-semibold text-white">{title}</p>
            <p className="mt-2 text-sm text-white/55">{message}</p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/75 transition hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-red-500 px-4 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function TableContainer({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#09111f]/80">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">{children}</table>
      </div>
    </div>
  )
}

export function TableHeader({ children }: { children: ReactNode }) {
  return (
    <thead className="bg-white/[0.03] text-xs uppercase tracking-[0.18em] text-white/40">
      {children}
    </thead>
  )
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-white/8">{children}</tbody>
}

export function TableEmpty({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td className="px-4 py-8 text-center text-white/45" colSpan={colSpan}>
        {message}
      </td>
    </tr>
  )
}

export function TableCell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <td className={['px-4 py-4 text-white/78', className].join(' ')}>{children}</td>
}

export function TableRow({
  children,
  onClick,
}: {
  children: ReactNode
  onClick?: () => void
}) {
  return (
    <tr
      className={onClick ? 'cursor-pointer transition hover:bg-white/[0.03]' : ''}
      onClick={onClick}
    >
      {children}
    </tr>
  )
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-[#0b1324] py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/25 focus:border-white/25"
      />
    </div>
  )
}

export function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// ─── Import Modal ──────────────────────────────────────────────────────────────

export function ImportModal({
  open,
  importLoading,
  importMessage,
  onClose,
  onSubmit,
  onFileChange,
  accept = '.xlsx,.xls',
}: {
  open: boolean
  importLoading: boolean
  importMessage: string
  onClose: () => void
  onSubmit: () => void
  onFileChange: (file: File | null) => void
  accept?: string
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[1.6rem] border border-white/10 bg-[#08101f] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Import Excel</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-white/75">
              Excel File <span className="text-red-400">*</span>
            </label>
            <input
              type="file"
              accept={accept}
              onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
              className="block w-full rounded-2xl border border-white/10 bg-[#0b1324] px-4 py-3 text-sm text-white file:mr-4 file:cursor-pointer file:rounded-xl file:border-0 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#050816] outline-none placeholder:text-white/25 focus:border-white/25"
            />
            <p className="mt-1.5 text-xs text-white/40">
              Supports .xlsx and .xls files. Download template for format reference.
            </p>
          </div>

          {importMessage ? (
            <p className={['rounded-xl border px-4 py-3 text-sm', importMessage.startsWith('Import') || importMessage.startsWith('Imported') || importMessage.includes('success')
              ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'
              : 'border-red-400/30 bg-red-400/10 text-red-100']}>
              {importMessage}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/75 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSubmit}
              disabled={importLoading}
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-[#050816] transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {importLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {importLoading ? 'Importing...' : 'Import'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Section Header ──────────────────────────────────────────────────────────────

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-white/55">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-3">{action}</div> : null}
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────────

export function EmptyState({ message, icon: Icon }: { message: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center">
      {Icon ? <Icon className="mb-3 h-8 w-8 text-white/25" /> : null}
      <p className="text-sm text-white/50">{message}</p>
    </div>
  )
}
