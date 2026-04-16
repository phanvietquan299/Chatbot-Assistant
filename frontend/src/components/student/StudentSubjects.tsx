import { useEffect, useState } from 'react'
import { IconBook, IconUsers, IconStar, IconChevronRight } from '@tabler/icons-react'
import { SubjectCard } from './StudentComponents'
import { apiGet } from '../../lib/dashboardApi'

interface SubjectItem {
  id: number; subject_code: string; subject_name: string; credits: number; active_students_count?: number
}
interface EnrollmentItem {
  id: number; subject: number; student: number; status: string; grade: number | null
}

const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Nhập môn Khoa học Máy tính', credits: 3, active_students_count: 18 },
  { id: 2, subject_code: 'AI201', subject_name: 'AI Ứng dụng', credits: 4, active_students_count: 12 },
  { id: 3, subject_code: 'DB301', subject_name: 'Cơ sở dữ liệu', credits: 3, active_students_count: 22 },
  { id: 4, subject_code: 'OS401', subject_name: 'Hệ điều hành', credits: 4, active_students_count: 15 },
]
const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, student: 3, status: 'ACTIVE', grade: null },
  { id: 2, subject: 2, student: 3, status: 'ACTIVE', grade: 8.5 },
  { id: 3, subject: 3, student: 3, status: 'ACTIVE', grade: 7.2 },
  { id: 4, subject: 4, student: 3, status: 'ACTIVE', grade: null },
]

export function StudentSubjects() {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [filter, setFilter] = useState('')

  useEffect(() => {
    Promise.all([
      apiGet<SubjectItem[]>('/subjects/manage/'),
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
    ]).then(([sr, er]) => {
      setSubjects(sr.data ?? fallbackSubjects)
      setEnrollments(er.data ?? fallbackEnrollments)
    })
  }, [])

  const filtered = subjects.filter(s =>
    `${s.subject_code} ${s.subject_name}`.toLowerCase().includes(filter.toLowerCase())
  )

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1.4rem] font-black text-white">Môn học của tôi</h2>
          <p className="mt-1 text-sm text-white/45">{subjects.length} môn đang theo học</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
            <IconBook className="h-4 w-4 text-white/30" />
            <input
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder="Tìm môn học..."
              className="w-48 bg-transparent text-sm text-white outline-none placeholder:text-white/30"
            />
          </div>
        </div>
      </div>

      {/* ── Stat row ────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Tổng môn', value: subjects.length, color: 'emerald' },
          { label: 'Đã có điểm', value: enrollments.filter(e => e.grade !== null).length, color: 'sky' },
          { label: 'Đang học', value: enrollments.filter(e => e.grade === null).length, color: 'amber' },
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card flex items-center gap-3 p-4">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-${color}-400/20 bg-${color}-400/10`}>
              <IconBook className={`h-5 w-5 text-${color}-300`} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
              <p className="mt-1 text-xl font-black text-white">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Subject grid ─────────────────────────────────────────── */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(s => {
            const enrollment = enrollments.find(e => e.subject === s.id)
            return (
              <SubjectCard
                key={s.id}
                code={s.subject_code}
                name={s.subject_name}
                credits={s.credits}
                studentCount={s.active_students_count}
                grade={enrollment?.grade ?? null}
                status={enrollment?.status ?? 'ACTIVE'}
              />
            )
          })}
        </div>
      ) : (
        <div className="glass-card flex flex-col items-center justify-center gap-3 py-16">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
            <IconBook className="h-8 w-8 text-white/20" />
          </div>
          <p className="text-sm text-white/40">Không tìm thấy môn học nào</p>
        </div>
      )}
    </div>
  )
}
