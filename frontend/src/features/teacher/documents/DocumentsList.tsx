import { useEffect, useState } from 'react'
import { FileText, Plus, Trash2, AlertCircle, Download } from 'lucide-react'
import { authFetch } from '../../../lib/dashboardApi'
import { getRagDocuments, type TeacherDocumentItem } from '../../../services/teacherService'
import { UploadDocumentModal } from './UploadDocumentModal'
import { API_BASE_URL } from '../../../shared/lib/auth'

export function DocumentsList() {
  const [rows, setRows] = useState<TeacherDocumentItem[]>([])
  const [message, setMessage] = useState('')
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState('')

  const loadDocuments = async () => {
    const result = await getRagDocuments()
    setRows(result.data ?? [])
    if (result.error) setMessage(result.error)
  }

  useEffect(() => {
    void loadDocuments()
  }, [])

  const handleDeleteDocument = async (docId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) {
      return
    }

    setDeleting(docId)
    setDeleteError('')

    try {
      const response = await authFetch(`/documents/uploads/${docId}/`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        setDeleteError('Failed to delete document')
        return
      }

      await loadDocuments()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeleting(null)
    }
  }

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
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-purple-600" />
          <h2 className="text-lg font-semibold text-zinc-900">Knowledge Base Documents</h2>
          <span className="text-xs text-zinc-500">({rows.length} documents)</span>
        </div>
        <button
          onClick={() => setIsUploadOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-3 py-2 text-xs font-medium text-white hover:bg-green-700 transition"
        >
          <Plus className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6">
        {rows.length === 0 ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
            <FileText className="mx-auto h-12 w-12 text-zinc-300" />
            <p className="mt-3 text-sm text-zinc-600">No documents uploaded yet. Upload your first document!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Title</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-zinc-700">Uploaded</th>
                  <th className="px-4 py-3 text-right font-medium text-zinc-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {rows.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3 text-zinc-900 font-medium">
                      <button
                        onClick={() => handleDownloadDocument(item)}
                        className="text-blue-600 hover:underline hover:text-blue-800 transition text-left"
                        title={item.title}
                      >
                        {item.title}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      <span className="inline-flex rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700">
                        {item.file_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 text-xs">
                      {new Date(item.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownloadDocument(item)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 transition"
                          title="Download document"
                        >
                          <Download className="h-3 w-3" />
                          Download
                        </button>
                        <button
                          onClick={() => handleDeleteDocument(item.id)}
                          disabled={deleting === item.id}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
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
        )}

        {deleteError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 flex gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-700">{deleteError}</p>
          </div>
        )}

        {message && (
          <div className="mt-4 rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <p className="text-xs text-yellow-700">{message}</p>
          </div>
        )}
      </div>

      <UploadDocumentModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => loadDocuments()}
      />
    </section>
  )
}
