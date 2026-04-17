import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { getSubjects, type SubjectItem } from '../../../services/adminService'

type SubjectControlProps = {
  title?: string
}

export function SubjectControl({ title = 'Quan ly mon hoc' }: SubjectControlProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    async function loadSubjects() {
      const result = await getSubjects()
      setSubjects(result.data ?? [])
    }

    void loadSubjects()
  }, [])

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return subjects.filter((subject) => {
      const target = `${subject.subject_code} ${subject.subject_name}`.toLowerCase()
      return !keyword || target.includes(keyword)
    })
  }, [query, subjects])

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Subject Control</p>
          <h2 className="mt-1 text-xl font-semibold text-black">{title}</h2>
        </div>

        <label className="relative block w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tim mon hoc..."
            className="h-10 w-full rounded-xl border border-zinc-300 bg-white pl-9 pr-3 text-sm text-black outline-none"
          />
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-[0.14em] text-zinc-500">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Ten mon</th>
              <th className="px-4 py-3 font-medium">Trang thai</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((subject) => (
              <tr key={subject.id} className="border-t border-zinc-200">
                <td className="px-4 py-3 font-medium text-black">{subject.subject_code}</td>
                <td className="px-4 py-3 text-zinc-700">{subject.subject_name}</td>
                <td className="px-4 py-3 text-zinc-600">{subject.status ?? (subject.is_active ? 'OPEN' : 'CLOSE')}</td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-center text-zinc-500" colSpan={3}>Khong co mon hoc phu hop.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  )
}
