import type { ReactNode } from 'react'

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
    <div>
      <label className="mb-2 block text-sm font-medium text-white/75">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="min-h-24 w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
        />
      ) : type === 'select' ? (
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition focus:border-white/25"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-white/10 bg-[#111111] px-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-white/25"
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
    <div className="flex items-center justify-between rounded-[1.2rem] border border-white/10 bg-[#09111f]/80 px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/50">{meta}</p>
      </div>
      <span className="text-sm font-semibold text-sky-200">{value}</span>
    </div>
  )
}

export const teacherLinks = [
  { label: 'Dashboard', to: '/dashboard', description: 'Tổng quan giảng dạy' },
  { label: 'Documents', to: '/dashboard/documents', description: 'Upload & quản lý tài liệu' },
  { label: 'Quizzes', to: '/dashboard/quizzes', description: 'Tạo & xem quiz' },
  { label: 'Chat', to: '/chat', description: 'Workspace chat AI' },
]
