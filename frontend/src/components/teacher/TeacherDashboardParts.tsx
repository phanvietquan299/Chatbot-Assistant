import type { ReactNode } from 'react'
import { IconBook, IconFileDescription, IconCalendarEvent, IconBrain, IconUpload, IconListCheck } from '@tabler/icons-react'
import { AccordionSection } from '../dashboard/Accordion'

/* ─── MetricCard ─────────────────────────────────────────────────── */
interface MetricCardProps {
  label: string
  value: number
  accent?: 'sky' | 'violet' | 'emerald' | 'amber'
  icon?: React.ComponentType<{ className?: string }>
}

const ACCENT_MAP = {
  sky:    { border: 'border-sky-400/25',    bg: 'bg-sky-400/10',    icon: 'text-sky-300',    label: 'text-sky-400/60' },
  violet: { border: 'border-violet-400/25', bg: 'bg-violet-400/10', icon: 'text-violet-300', label: 'text-violet-400/60' },
  emerald:{ border: 'border-emerald-400/25',bg:'bg-emerald-400/10',  icon: 'text-emerald-300',label: 'text-emerald-400/60' },
  amber:  { border: 'border-amber-400/25',  bg: 'bg-amber-400/10',  icon: 'text-amber-300',  label: 'text-amber-400/60' },
} as const

export function MetricCard({ label, value, accent = 'sky', icon: Icon }: MetricCardProps) {
  const c = ACCENT_MAP[accent]
  return (
    <div className={`glass-card flex items-center justify-between gap-4 p-5 ${c.border}`}>
      <div className="min-w-0">
        <p className={`text-[11px] uppercase tracking-[0.28em] ${c.label}`}>{label}</p>
        <p className="mt-2 text-[2rem] font-bold leading-none tracking-tight text-white">{value}</p>
      </div>
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${c.border} ${c.bg} ${c.icon}`}>
        {Icon ? <Icon className="h-5 w-5" /> : <IconBook className="h-5 w-5" />}
      </div>
    </div>
  )
}

/* ─── InputField ─────────────────────────────────────────────────── */
export function InputField({
  label,
  value,
  onChange,
  placeholder,
  textarea,
  type = 'text',
  options = [],
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  textarea?: boolean
  type?: 'text' | 'select'
  options?: Array<{ label: string; value: string }>
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[12px] font-medium uppercase tracking-[0.18em] text-white/40">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="w-full resize-none rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-white placeholder:text-white/25 outline-none transition focus:border-sky-400/40 focus:bg-white/[0.06]"
        />
      ) : type === 'select' ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full cursor-pointer appearance-none rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 text-sm text-white outline-none transition focus:border-sky-400/40"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#08101f]">{opt.label}</option>
          ))}
        </select>
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 text-sm text-white placeholder:text-white/25 outline-none transition focus:border-sky-400/40"
        />
      )}
    </div>
  )
}

export function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <details className="group rounded-[1.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-4 shadow-[0_14px_50px_rgba(0,0,0,0.14)]">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <p className="text-sm text-white/55">{description}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-white/55 transition group-open:bg-white group-open:text-black">
          Click
        </span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}

export function ActivityRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 transition hover:bg-white/[0.05]">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-xs text-white/40">{meta}</p>
      </div>
      <span className="ml-3 shrink-0 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-200">{value}</span>
    </div>
  )
}

/* ─── MiniList ───────────────────────────────────────────────────── */
export function MiniList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-white/40">{title}</p>
      <div className="space-y-2">
        {items.length > 0 ? items.slice(0, 5).map((item, i) => (
          <div key={`${item}-${i}`} className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2.5 text-sm text-white/75">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400/60" />
            <span className="truncate">{item}</span>
          </div>
        )) : (
          <div className="rounded-xl border border-dashed border-white/[0.07] px-3 py-3 text-center text-xs text-white/30">No data</div>
        )}
      </div>
    </div>
  )
}

/* ─── Section (accordion wrapper) ───────────────────────────────── */
export { AccordionSection }

/* ─── Nav links ─────────────────────────────────────────────────── */
export const teacherLinks = [
  { label: 'Overview',      to: '/teacher',            description: 'Tổng quan lớp học' },
  { label: 'Upload Doc',  to: '/teacher#upload-doc', description: 'Đăng tài liệu mới' },
  { label: 'Generate Quiz', to: '/teacher#quiz',      description: 'Tạo quiz từ AI' },
  { label: 'My Subjects',   to: '/teacher#subjects',   description: 'Môn đang phụ trách' },
  { label: 'Schedules',     to: '/teacher#schedules',  description: 'Lịch thi & phòng' },
  { label: 'Quizzes',       to: '/teacher#quizzes',    description: 'Quiz đã tạo' },
]
