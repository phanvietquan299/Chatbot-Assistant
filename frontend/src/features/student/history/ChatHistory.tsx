import { useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import { getStudentSessions, type StudentChatSession } from '../../../services/studentService'
import { Pagination } from '../../../shared/components/Pagination'
import { appEvents, EVENTS } from '../../../shared/lib/eventEmitter'

const ITEMS_PER_PAGE = 10

export function ChatHistory() {
  const [rows, setRows] = useState<StudentChatSession[]>([])
  const [message, setMessage] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    let active = true

    async function load() {
      const result = await getStudentSessions()
      if (!active) {
        return
      }

      setRows(result.data ?? [])
      if (result.error) setMessage(result.error)
    }

    void load()

    const unsubscribe = appEvents.on(EVENTS.CHAT_SESSIONS_UPDATED, () => {
      void load()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const totalPages = Math.ceil(rows.length / ITEMS_PER_PAGE)
  const paginatedRows = rows.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  )

  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-zinc-900">Chat History</h2>
          <span className="text-xs text-zinc-500">({rows.length} total)</span>
        </div>

        {rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
            <MessageSquare className="mx-auto h-12 w-12 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-600">No chat sessions yet. Start by asking a question!</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-zinc-700">Title</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-700">Subject</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-700">Messages</th>
                    <th className="px-4 py-3 text-left font-medium text-zinc-700">Last Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {paginatedRows.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50 transition">
                      <td className="px-4 py-3 text-zinc-900 font-medium">{item.title}</td>
                      <td className="px-4 py-3 text-zinc-600">{item.subject ?? 'General'}</td>
                      <td className="px-4 py-3 text-zinc-600">{item.message_count ?? 0}</td>
                      <td className="px-4 py-3 text-zinc-600 text-xs">
                        {(item.message_count ?? 0) > 0
                          ? new Date(item.last_message_at || item.updated_at || item.created_at).toLocaleDateString('vi-VN', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Đã xoá lịch sử'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <Pagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            )}
          </>
        )}

        {message && (
          <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <p className="text-xs text-yellow-700">{message}</p>
          </div>
        )}
      </div>
    </section>
  )
}
