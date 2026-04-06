import type { ReactNode } from 'react'

interface StudentDashboardLayoutProps {
  subjectSelector: ReactNode
  leftPanel: ReactNode
  knowledgePanel: ReactNode
  quizPanel: ReactNode
  activityPanel: ReactNode
  statusPanel?: ReactNode
}

export function StudentDashboardLayout({
  subjectSelector,
  leftPanel,
  knowledgePanel,
  quizPanel,
  activityPanel,
  statusPanel,
}: StudentDashboardLayoutProps) {
  return (
    <div className="min-h-0 space-y-6">
      <div className="rounded-[1.75rem] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-white/35">Student dashboard</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-white">Learn, chat, and practice</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-white/60">
              Chọn môn học để xem đúng tài liệu, chat theo ngữ cảnh và làm quiz nhanh trong cùng một không gian gọn.
            </p>
          </div>

          <div className="min-w-[280px] rounded-[1.4rem] border border-white/10 bg-[#09111f]/80 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
            {subjectSelector}
          </div>
        </div>

        {statusPanel ? <div className="mt-4">{statusPanel}</div> : null}
      </div>

      <div className="grid min-h-0 gap-6 xl:grid-cols-[1.6fr_0.84fr]">
        <div className="min-h-0 space-y-6 overflow-y-auto pr-1">{leftPanel}</div>

        <div className="space-y-6">
          {knowledgePanel}
          {quizPanel}
          {activityPanel}
        </div>
      </div>
    </div>
  )
}