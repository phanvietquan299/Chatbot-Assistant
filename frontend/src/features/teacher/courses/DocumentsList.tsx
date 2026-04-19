import { useEffect, useState } from 'react'
import { FileText, Trash2, AlertCircle, Search, Download } from 'lucide-react'
import { authFetch } from '../../../lib/dashboardApi'
import { getRagDocuments, type TeacherDocumentItem } from '../../../services/teacherService'
import { Pagination } from '../../../shared/components/Pagination'
import { DeleteConfirmModal } from '../../admin/shared/DeleteConfirmModal'
import { Toast } from '../../../shared/components/Toast'
import { useToast } from '../../../shared/hooks/useToast'
import { API_BASE_URL } from '../../../shared/lib/auth'

const ITEMS_PER_PAGE = 5

interface DocumentsListProps {
  subjectId: number
}

export function DocumentsList({ subjectId }: DocumentsListProps) {
  const [allRows, setAllRows] = useState<TeacherDocumentItem[]>([])
  const [displayRows, setDisplayRows] = useState<TeacherDocumentItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TeacherDocumentItem | null>(null)
  const { toasts, removeToast, success } = useToast()

  const loadDocuments = async () => {
    const result = await getRagDocuments(subjectId)
    const docs = result.data ?? []
    setAllRows(docs)
    setCurrentPage(1)
    if (result.error) setMessage(result.error)
  }

  useEffect(() => {
    void loadDocuments()
  }, [subjectId])

  // Filter documents based on search query
  const filteredRows = allRows.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.file_type?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  useEffect(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE
    const endIdx = startIdx + ITEMS_PER_PAGE
    setDisplayRows(filteredRows.slice(startIdx, endIdx))
  }, [filteredRows, currentPage])

  const handleDeleteDocument = (item: TeacherDocumentItem) => {
    setDeleteTarget(item)
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return

    setDeleting(deleteTarget.id)
    setDeleteError('')

    try {
      const response = await authFetch(`/documents/uploads/${deleteTarget.id}/`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        setDeleteError('Failed to delete document')
        return
      }

      success(`Document "${deleteTarget.title}" deleted successfully`)
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
      await loadDocuments()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeleting(null)
    }
  }

  const totalPages = Math.ceil(filteredRows.length / ITEMS_PER_PAGE)

  const getFileUrl = (doc: TeacherDocumentItem) => {
    if (!doc) return ''
    // If file field contains full URL, use it
    if (doc.file && doc.file.startsWith('http')) return doc.file
    // If file field contains path, construct full URL
    if (doc.file) return `${API_BASE_URL}${doc.file}`
    // Fallback: construct URL from file_path
    if (doc.file_path) return `${API_BASE_URL}/media/documents/${doc.file_path}`
    return ''
  }

  const handleDownloadDocument = (doc: TeacherDocumentItem) => {
    const url = getFileUrl(doc)
    if (url) {
      window.open(url, '_blank')
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-noir-border bg-noir-card p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-white" />
          <h2 className="text-lg font-semibold text-white">Documents</h2>
          <span className="text-xs text-noir-muted">({allRows.length} documents)</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" />
        <input
          type="text"
          placeholder="Search documents..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            setCurrentPage(1)
          }}
          className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 pl-10 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
        />
      </div>

      {/* Documents Table */}
      <div>
        {allRows.length === 0 ? (
          <div className="rounded-lg border border-noir-border bg-noir-sidebar p-6 text-center">
            <FileText className="mx-auto h-12 w-12 text-noir-muted" />
            <p className="mt-3 text-sm text-noir-muted">No documents uploaded yet</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="rounded-lg border border-noir-border bg-noir-sidebar p-6 text-center">
            <p className="text-sm text-noir-muted">No documents match your search</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b border-noir-border bg-noir-sidebar">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-white">Title</th>
                    <th className="px-4 py-3 text-left font-medium text-white">Type</th>
                    <th className="px-4 py-3 text-left font-medium text-white">Uploaded</th>
                    <th className="px-4 py-3 text-right font-medium text-white">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-noir-border">
                  {displayRows.map((item) => (
                    <tr key={item.id} className="hover:bg-noir-sidebar transition">
                      <td className="px-4 py-3 text-white font-medium">
                        <button
                          onClick={() => handleDownloadDocument(item)}
                          className="text-blue-400 hover:underline hover:text-blue-300 transition text-left"
                          title={item.title}
                        >
                          {item.title}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-noir-muted">
                        <span className="inline-flex rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                          {item.file_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-noir-muted text-xs">
                        {new Date(item.created_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleDownloadDocument(item)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-400 hover:bg-blue-500/20 transition"
                            title="Download document"
                          >
                            <Download className="h-3 w-3" />
                            Download
                          </button>
                          <button
                            onClick={() => handleDeleteDocument(item)}
                            disabled={deleting === item.id}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition"
                          >
                            <Trash2 className="h-3 w-3" />
                            {deleting === item.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-noir-border pt-4">
                <p className="text-xs text-noir-muted">
                  Showing {displayRows.length > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredRows.length)} of {filteredRows.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="rounded border border-noir-border px-2 py-1 text-xs text-white hover:bg-noir-sidebar disabled:opacity-50 transition"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded border border-noir-border px-2 py-1 text-xs text-white hover:bg-noir-sidebar disabled:opacity-50 transition"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {deleteError && (
          <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 flex gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-400">{deleteError}</p>
          </div>
        )}

        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false)
            setDeleteTarget(null)
          }}
          onConfirm={handleConfirmDelete}
          title="Delete Document"
          message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
          confirmText="Delete"
          isLoading={deleting !== null}
        />

        <Toast toasts={toasts} onRemove={removeToast} />
      </div>
    </section>
  )
}
