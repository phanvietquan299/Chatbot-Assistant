import { IconBook, IconClipboardCheck, IconCalendarEvent, IconMessageChatbot, IconBrain } from '@tabler/icons-react'
import { AccordionSection } from '../dashboard/Accordion'

/* ─── MetricCard ─────────────────────────────────────────────────── */
interface MetricCardProps {
  label: string
  value: number
  accent?: 'emerald' | 'sky' | 'violet' | 'amber'
  icon?: React.ComponentType<{ className?: string }>
}

const ACCENT_MAP = {
  emerald: { border: 'border-emerald-400/25', bg: 'bg-emerald-400/10', icon: 'text-emerald-300', label: 'text-emerald-400/60' },
  sky:     { border: 'border-sky-400/25',    bg: 'bg-sky-400/10',    icon: 'text-sky-300',    label: 'text-sky-400/60' },
  violet:  { border: 'border-violet-400/25', bg: 'bg-violet-400/10', icon: 'text-violet-300', label: 'text-violet-400/60' },
  amber:  { border: 'border-amber-400/25',   bg: 'bg-amber-400/10',  icon: 'text-amber-300',  label: 'text-amber-400/60' },
} as const

const CARD_ICONS = [IconBook, IconClipboardCheck, IconCalendarEvent, IconMessageChatbot, IconBrain]

export function MetricCard({ label, value, accent = 'emerald', icon: Icon }: MetricCardProps) {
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

/* ─── List ───────────────────────────────────────────────────────── */
export function List({ items }: { items: string[] }) {
  return (
    <div className="space-y-2">
      {items.length > 0 ? items.map((item, i) => (
        <div key={`${item}-${i}`} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 text-sm text-white/75">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/60" />
          <span className="truncate">{item}</span>
        </div>
      )) : (
        <div className="rounded-xl border border-dashed border-white/[0.07] py-4 text-center text-xs text-white/30">No records found</div>
      )}
    </div>
  )
}

/* ─── CompactRow ─────────────────────────────────────────────────── */
export function CompactRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 transition hover:bg-white/[0.04]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-xs text-white/40">{meta}</p>
      </div>
      <span className="ml-3 shrink-0 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">{value}</span>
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
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/60" />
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
export const studentLinks = [
  { label: 'Overview',     to: '/student',              description: 'Tổng quan cá nhân' },
  { label: 'Subjects',     to: '/student#subjects',      description: 'Môn đang theo học' },
  { label: 'Enrollments', to: '/student#enrollments',   description: 'Trạng thái đăng ký' },
  { label: 'Schedules',    to: '/student#schedules',    description: 'Lịch thi' },
  { label: 'Sessions',     to: '/student#sessions',    description: 'Lịch sử chat' },
  { label: 'Quizzes',      to: '/student#quizzes',      description: 'Quiz khả dụng' },
]
