import { useEffect, useState } from 'react'
import { Activity } from 'lucide-react'
import { getActivityLogs, getMonitoringOverview, type ActivityLogItem, type MonitoringOverview } from '../../../services/adminService'

export function SystemMonitor() {
  const [monitoring, setMonitoring] = useState<MonitoringOverview | null>(null)
  const [logs, setLogs] = useState<ActivityLogItem[]>([])

  useEffect(() => {
    async function loadData() {
      const [monitoringRes, logsRes] = await Promise.all([
        getMonitoringOverview(),
        getActivityLogs(6),
      ])

      setMonitoring(monitoringRes.data)
      setLogs(logsRes.data?.results ?? [])
    }

    void loadData()
  }, [])

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">
        <Activity className="h-4 w-4 text-zinc-700" />
        System Monitor
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Services</p>
          <p className="mt-2 text-2xl font-semibold text-black">{monitoring?.docker_services?.length ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Docs Total</p>
          <p className="mt-2 text-2xl font-semibold text-black">{monitoring?.documents?.total ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">Docs Active</p>
          <p className="mt-2 text-2xl font-semibold text-black">{monitoring?.documents?.active ?? 0}</p>
        </div>
      </div>

      <div className="space-y-2">
        {logs.map((log) => (
          <div key={String(log.id)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
            <p className="font-medium text-black">{log.description}</p>
            <p className="mt-1 text-xs text-zinc-500">{log.user_email} · {log.action}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
