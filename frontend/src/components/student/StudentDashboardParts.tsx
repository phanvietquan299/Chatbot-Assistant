import type { ReactNode } from 'react'

export function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#09111f]/80 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
      <p className="text-xs uppercase tracking-[0.3em] text-white/40">{label}</p>
      <p className="mt-3 text-3xl font-black text-white">{value}</p>
    </div>
  )
}

export function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.03))] p-4 shadow-[0_14px_50px_rgba(0,0,0,0.14)]">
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

export function List({ items }: { items: string[] }) {
  return (
    <div className="space-y-2 text-sm text-white/80">
      {items.length > 0 ? items.map((item) => (
        <div key={item} className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2">{item}</div>
      )) : <div className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2 text-white/50">No data</div>}
    </div>
  )
}

export function CompactRow({ title, value, meta }: { title: string; value: string; meta: string }) {
  return (
    <div className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-[#09111f]/80 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/50">{meta}</p>
      </div>
      <span className="text-sm font-semibold text-emerald-200">{value}</span>
    </div>
  )
}

export function MiniList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-white">{title}</p>
      <div className="space-y-2 text-sm text-white/80">
        {items.length > 0 ? items.slice(0, 4).map((item) => (
          <div key={item} className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2">{item}</div>
        )) : <div className="rounded-xl border border-white/10 bg-[#09111f]/80 px-3 py-2 text-white/50">No data</div>}
      </div>
    </div>
  )
}

export const studentLinks = [
  { label: 'Overview', to: '/student', description: 'Tổng quan cá nhân' },
  { label: 'Subjects', to: '/student#subjects', description: 'Môn học đang học' },
  { label: 'Enrollments', to: '/student#enrollments', description: 'Trạng thái đăng ký' },
  { label: 'Schedules', to: '/student#schedules', description: 'Lịch thi' },
  { label: 'Chats', to: '/student#sessions', description: 'Lịch sử chat' },
  { label: 'Quizzes', to: '/student#quizzes', description: 'Quiz available' },
]
