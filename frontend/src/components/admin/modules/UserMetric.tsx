import { useEffect, useState } from 'react'
import { Database, FileText, Users } from 'lucide-react'
import { getDocuments, getSubjects, getUsers } from '../../../services/adminService'

type MetricRowProps = {
  label: string
  value: number
  icon: typeof Users
}

function MetricRow({ label, value, icon: Icon }: MetricRowProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">{label}</span>
        <Icon className="h-4 w-4 text-zinc-700" />
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-black">{value}</p>
    </div>
  )
}

export function UserMetric() {
  const [users, setUsers] = useState(0)
  const [subjects, setSubjects] = useState(0)
  const [documents, setDocuments] = useState(0)

  useEffect(() => {
    async function loadMetrics() {
      const [usersRes, subjectsRes, documentsRes] = await Promise.all([
        getUsers(),
        getSubjects(),
        getDocuments(),
      ])

      setUsers(usersRes.data?.length ?? 0)
      setSubjects(subjectsRes.data?.length ?? 0)
      setDocuments(documentsRes.data?.length ?? 0)
    }

    void loadMetrics()
  }, [])

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">User Metrics</p>
        <h2 className="mt-1 text-xl font-semibold text-black">So lieu he thong</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricRow label="Users" value={users} icon={Users} />
        <MetricRow label="Subjects" value={subjects} icon={Database} />
        <MetricRow label="Documents" value={documents} icon={FileText} />
      </div>
    </section>
  )
}
