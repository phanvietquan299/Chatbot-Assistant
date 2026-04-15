import { useEffect, useMemo, useState } from 'react'
import { IconTrophy, IconStar, IconTrendingUp, IconBook } from '@tabler/icons-react'
import { apiGet } from '../../lib/dashboardApi'

interface EnrollmentItem {
  id: number; subject: number; student: number; status: string; grade: number | null
}
interface SubjectItem {
  id: number; subject_code: string; subject_name: string; credits: number
}

const fallbackEnrollments: EnrollmentItem[] = [
  { id: 1, subject: 1, student: 3, status: 'ACTIVE', grade: 9.2 },
  { id: 2, subject: 2, student: 3, status: 'ACTIVE', grade: 8.5 },
  { id: 3, subject: 3, student: 3, status: 'ACTIVE', grade: 7.0 },
  { id: 4, subject: 4, student: 3, status: 'ACTIVE', grade: null },
]
const fallbackSubjects: SubjectItem[] = [
  { id: 1, subject_code: 'CS101', subject_name: 'Nhập môn Khoa học Máy tính', credits: 3 },
  { id: 2, subject_code: 'AI201', subject_name: 'AI Ứng dụng', credits: 4 },
  { id: 3, subject_code: 'DB301', subject_name: 'Cơ sở dữ liệu', credits: 3 },
  { id: 4, subject_code: 'OS401', subject_name: 'Hệ điều hành', credits: 4 },
]

function getGradeColor(grade: number) {
  if (grade >= 9) return { text: 'text-emerald-300', bg: 'bg-emerald-400/10 border-emerald-400/30', label: 'Xuất sắc' }
  if (grade >= 8) return { text: 'text-emerald-300', bg: 'bg-emerald-400/10 border-emerald-400/30', label: 'Giỏi' }
  if (grade >= 7) return { text: 'text-sky-300', bg: 'bg-sky-400/10 border-sky-400/30', label: 'Khá' }
  if (grade >= 6) return { text: 'text-sky-300', bg: 'bg-sky-400/10 border-sky-400/30', label: 'Trung bình' }
  return { text: 'text-amber-300', bg: 'bg-amber-400/10 border-amber-400/30', label: 'Yếu' }
}

export function StudentResults() {
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [sortBy, setSortBy] = useState<'grade' | 'name'>('grade')

  useEffect(() => {
    Promise.all([
      apiGet<EnrollmentItem[]>('/subjects/enrollments/'),
      apiGet<SubjectItem[]>('/subjects/manage/'),
    ]).then(([er, sr]) => {
      setEnrollments(er.data ?? fallbackEnrollments)
      setSubjects(sr.data ?? fallbackSubjects)
    })
  }, [])

  const graded = enrollments.filter(e => e.grade !== null)
  const average = useMemo(() => {
    if (!graded.length) return null
    return (graded.reduce((s, e) => s + (e.grade ?? 0), 0) / graded.length).toFixed(2)
  }, [enrollments])

  const sorted = [...enrollments]
    .filter(e => e.grade !== null)
    .sort((a, b) => sortBy === 'grade' ? (b.grade ?? 0) - (a.grade ?? 0) : 0)

  const maxGrade = sorted.length > 0 ? sorted[0] : null
  const minGrade = sorted.length > 0 ? sorted[sorted.length - 1] : null

  return (
    <div className="space-y-5">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1.4rem] font-black text-white">Kết quả học tập</h2>
          <p className="mt-1 text-sm text-white/45">{graded.length}/{enrollments.length} môn đã có điểm</p>
        </div>
        <div className="flex gap-2">
          {(['grade', 'name'] as const).map(s => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={`rounded-xl border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                sortBy === s
                  ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-white/40 hover:border-white/20'
              }`}
            >
              {s === 'grade' ? 'Theo điểm' : 'Theo tên'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Overview cards ─────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-4">
        {/* Average */}
        <div className="glass-card flex items-center gap-4 p-5 border-emerald-400/15">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10">
            <span className={`text-2xl font-black ${average ? getGradeColor(parseFloat(average)).text : 'text-white/30'}`}>
              {average ?? '—'}
            </span>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/40">Điểm TB</p>
            <p className="mt-1 text-sm font-bold text-white">/ 10</p>
          </div>
        </div>

        {/* Highest */}
        {maxGrade && (() => {
          const s = subjects.find(sub => sub.id === maxGrade.subject)
          const gc = getGradeColor(maxGrade.grade!)
          return (
            <div className="glass-card flex items-center gap-4 p-5 border-amber-400/15">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10">
                <span className="text-2xl font-black text-amber-300">↑</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Điểm cao nhất</p>
                <p className="mt-1 truncate text-sm font-bold text-white">{s?.subject_code ?? `#${maxGrade.subject}`}</p>
              </div>
            </div>
          )
        })()}

        {/* Lowest */}
        {minGrade && (() => {
          const s = subjects.find(sub => sub.id === minGrade.subject)
          return (
            <div className="glass-card flex items-center gap-4 p-5 border-sky-400/15">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10">
                <span className="text-2xl font-black text-sky-300">↓</span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Cần cải thiện</p>
                <p className="mt-1 truncate text-sm font-bold text-white">{s?.subject_code ?? `#${minGrade.subject}`}</p>
              </div>
            </div>
          )
        })()}

        {/* Credits */}
        <div className="glass-card flex items-center gap-4 p-5 border-violet-400/15">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-400/25 bg-violet-400/10">
            <IconBook className="h-6 w-6 text-violet-300" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-white/40">Tín chỉ đạt</p>
            <p className="mt-1 text-sm font-bold text-white">
              {enrollments.filter(e => e.grade !== null).reduce((sum, e) => sum + (subjects.find(s => s.id === e.subject)?.credits ?? 0), 0)} / {subjects.reduce((sum, s) => sum + s.credits, 0)}
            </p>
          </div>
        </div>
      </div>

      {/* ── Results table ──────────────────────────────────────── */}
      <div className="glass-card overflow-hidden">
        <div className="border-b border-white/[0.07] px-6 py-4">
          <p className="text-sm font-bold text-white">Chi tiết điểm số</p>
        </div>

        <div className="divide-y divide-white/[0.04]">
          {sorted.length > 0 ? sorted.map(e => {
            const subject = subjects.find(s => s.id === e.subject)
            const gc = getGradeColor(e.grade!)
            return (
              <div key={e.id} className="flex items-center gap-4 px-6 py-4 transition hover:bg-white/[0.02]">
                {/* Subject info */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{subject?.subject_name ?? `Môn #${e.subject}`}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-white/40">
                    <span>{subject?.subject_code}</span>
                    <span>·</span>
                    <span>{subject?.credits} tín chỉ</span>
                  </p>
                </div>

                {/* Grade */}
                <div className="flex items-center gap-3">
                  <div className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${gc.bg}`}>
                    <IconStar className={`h-3.5 w-3.5 ${gc.text}`} />
                    <span className={`text-sm font-black ${gc.text}`}>{e.grade!.toFixed(1)}</span>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${gc.bg} ${gc.text}`}>
                    {gc.label}
                  </span>
                </div>
              </div>
            )
          }) : (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <IconTrophy className="h-12 w-12 text-white/15" />
              <p className="text-sm text-white/40">Chưa có kết quả nào. Hoàn thành các bài kiểm tra để xem điểm.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
