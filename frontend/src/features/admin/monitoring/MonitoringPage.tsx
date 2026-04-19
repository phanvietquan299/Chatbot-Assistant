import { useEffect, useState } from 'react'
import { getDockerStatus, getSystemLogs, type DockerServiceStatus, type SystemLogItem } from '../../../services/adminService'

export function MonitoringPage() {
  const [dockerServices, setDockerServices] = useState<DockerServiceStatus[]>([])
  const [logs, setLogs] = useState<SystemLogItem[]>([])
  const [logQuery, setLogQuery] = useState('')
  const [message, setMessage] = useState('')

  const filteredLogs = logs.filter((log) => {
    const normalized = logQuery.trim().toLowerCase()
    if (!normalized) return true
    return `${log.action} ${log.user_email} ${log.description}`.toLowerCase().includes(normalized)
  })

  useEffect(() => {
    async function loadData() {
      const [dockerResult, logsResult] = await Promise.all([
        getDockerStatus(),
        getSystemLogs(12),
      ])

      setDockerServices(dockerResult.data ?? [])
      setLogs(logsResult.data ?? [])

      if (dockerResult.error || logsResult.error) {
        setMessage(dockerResult.error ?? logsResult.error ?? '')
      }
    }

    void loadData()
  }, [])

  function handleClearLogs() {
    setLogs([])
    setMessage('Da xoa logs tren man hinh hien tai.')
  }

  function handleDownloadLogs() {
    const content = logs
      .map((log) => `[${log.created_at}] [${log.action}] ${log.user_email} - ${log.description}`)
      .join('\n')

    const blob = new Blob([content || 'No logs available.'], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `system-logs-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">3.6 Monitoring</p>
      <h2 className="mt-1 text-xl font-semibold text-black">Terminal log va Docker services</h2>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {dockerServices.map((service) => (
          <div key={service.name} className="rounded-xl border border-zinc-200 bg-white p-3">
            <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">{service.name}</p>
            <p className="mt-1 text-sm font-semibold text-black">{service.status}</p>
            <span className={[
              'mt-2 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold',
              service.healthy ? 'border-black bg-black text-white' : 'border-zinc-400 bg-white text-zinc-700',
            ].join(' ')}>
              {service.healthy ? 'RUNNING' : 'STOPPED'}
            </span>
          </div>
        ))}
        {dockerServices.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-500 md:col-span-3">
            Chua doc duoc trang thai docker service.
          </div>
        ) : null}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-black text-zinc-100">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-3 py-2">
          <span className="text-xs uppercase tracking-[0.15em] text-zinc-400">Terminal Logs</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClearLogs}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:border-zinc-500"
            >
              Clear Logs
            </button>
            <button
              type="button"
              onClick={handleDownloadLogs}
              className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-[11px] font-semibold text-zinc-200 hover:border-zinc-500"
            >
              Download Logs
            </button>
          </div>
        </div>
        <div className="border-b border-zinc-800 p-3">
          <input
            value={logQuery}
            onChange={(event) => setLogQuery(event.target.value)}
            placeholder="Search action / email / description"
            className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-100 placeholder:text-zinc-500"
          />
        </div>
        <div className="max-h-64 space-y-2 overflow-y-auto p-3 font-mono text-xs">
          {filteredLogs.map((log) => (
            <div key={String(log.id)} className="rounded border border-zinc-800 bg-zinc-900 px-2 py-1.5">
              <p className="text-zinc-200">[{log.action}] {log.description}</p>
              <p className="mt-1 text-zinc-500">{log.user_email} | {new Date(log.created_at).toLocaleString()}</p>
            </div>
          ))}
          {filteredLogs.length === 0 ? <p className="text-zinc-500">Khong co logs phu hop.</p> : null}
        </div>
      </div>

      {message ? <p className="mt-3 text-sm text-zinc-600">{message}</p> : null}
    </section>
  )
}
