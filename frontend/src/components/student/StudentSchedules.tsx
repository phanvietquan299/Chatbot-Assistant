import { useEffect, useState } from 'react'
import { IconCalendarEvent, IconClock, IconChevronRight } from '@tabler/icons-react'
import { ScheduleCard } from './StudentComponents'
import { apiGet } from '../../lib/dashboardApi'

interface ScheduleItem {
  id: number; subject: number; title: string; exam_type: string; exam_date: string
}
interface SubjectItem {
  id: number; subject_code: string; subject_name: string
}

const fallbackSchedules: ScheduleItem[] = [
  { id: 1, subject: 1, title: 'Giữa kỳ CS101 — Nhập môn KHMT', exam_type: 'MIDTERM', exam_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0] },
  { id: 2, subject: 2, title: 'Cuối kỳ AI201 — AI Ứng dụng', exam_type: 'FINAL', exam_date: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0] },
  { id: 3, subject: 3, title: 'Giữa kỳ DB301 — Cơ sở dữ liệu', exam_type: 'MIDTERM', exam_date: new Date(Date.now() + 35 * 86400000).toISOString().split('T')[0] },
  { id: 4, subject: 4, title: 'Cuối kỳ OS401 — Hệ điều hành', exam_type: 'FINAL', exam_date: new Date(Date.now() + 50 * 86400000).toISOString().split('T')[0] },
]
const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Nhập môn KHMT' },
  { id: 2, subject_code: 'AI201', subject_name: 'AI Ứng dụng' },
  { id: 3, subject_code: 'DB301', subject_name: 'Cơ sở dữ liệu' },
  { id: 4, subject_code: 'OS401', subject_name: 'Hệ điều hành' },
]

export function StudentSchedules() {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [filterType, setFilterType] = useState('ALL')

  useEffect(() => {
    Promise.all([
      apiGet<ScheduleItem[]>('/subjects/exam-schedules/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
    ]).then(([sr, subj]) => {
      setSchedules(sr.data ?? fallbackSchedules)
      setSubjects(subj.data ?? fallbackSubjects)
    })
  }, [])

  const sorted = [...schedules]
    .filter(s => filterType === 'ALL' || s.exam_type === filterType)
    .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime())

  const upcomingCount = sorted.filter(s => new Date(s.exam_date) >= new Date()).length
  const urgentCount = sorted.filter(s => {
    const days = Math.ceil((new Date(s.exam_date).getTime() - Date.now()) / 86400000)
    return days >= 0 && days <= 7
  }).length

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1.4rem] font-black text-white">Lịch thi</h2>
          <p className="mt-1 text-sm text-white/45">{schedules.length} kỳ thi · {upcomingCount} sắp tới · {urgentCount} gấp</p>
        </div>
        <div className="flex gap-2">
          {['ALL', 'MIDTERM', 'FINAL'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                filterType === type
                  ? 'border-violet-400/30 bg-violet-400/10 text-violet-300'
                  : 'border-white/10 bg-white/5 text-white/40 hover:border-white/20'
              }`}
            >
              {type === 'ALL' ? 'Tất cả' : type === 'MIDTERM' ? 'Giữa kỳ' : 'Cuối kỳ'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary stats ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Tổng kỳ thi', value: schedules.length, color: 'violet' },
          { label: 'Sắp tới', value: upcomingCount, color: 'emerald' },
          { label: 'Gấp (< 7 ngày)', value: urgentCount, color: 'amber' },
          { label: 'Đã hoàn thành', value: schedules.length - upcomingCount, color: 'sky' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card flex items-center gap-3 p-4">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-${color}-400/20 bg-${color}-400/10`}>
              <IconCalendarEvent className={`h-5 w-5 text-${color}-300`} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
              <p className="mt-1 text-xl font-black text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Schedule list ──────────────────────────────────────── */}
      <div className="space-y-3">
        {sorted.length > 0 ? sorted.map(s => {
          const subject = subjects.find(sub => sub.id === s.subject)
          return (
            <ScheduleCard
              key={s.id}
              title={s.title}
              examType={s.exam_type as any}
              examDate={s.exam_date}
              subjectCode={subject?.subject_code}
            />
          )
        }) : (
          <div className="glass-card flex flex-col items-center justify-center gap-3 py-16">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
              <IconCalendarEvent className="h-8 w-8 text-white/20" />
            </div>
            <p className="text-sm text-white/40">Không có lịch thi phù hợp</p>
          </div>
        )}
      </div>
    </div>
  )
}
