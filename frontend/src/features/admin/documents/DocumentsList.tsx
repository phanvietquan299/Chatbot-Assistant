import { useEffect, useState } from 'react'
import { Trash2, FileText, Search, Filter, Download } from 'lucide-react'
import { getDocuments, deleteSystemDocument, type DocumentItem } from '../../../services/adminService'
import { API_BASE_URL } from '../../../shared/lib/auth'

const PAGE_SIZE = 15

export function DocumentsList() {
  const [documents, setDocuments] = useState<any[]>([])
  const [filteredDocs, setFilteredDocs] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  async function loadDocuments() {
    setLoading(true)
    try {
      const result = await getDocuments()
      // Enrich with subject names
      const enrichedDocs = (result.data ?? []).map((doc: any) => ({
        ...doc,
        subject_name: doc.subject_name || `Course ${doc.subject}`,
        uploaded_by: doc.uploaded_by || 'Unknown',
        file_type: doc.file_type || 'PDF',
        created_at: doc.created_at || new Date().toISOString(),
      }))
      setDocuments(enrichedDocs)
    } catch (error) {
      setMessage('Error loading documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  useEffect(() => {
    let filtered = documents
    if (search) {
      filtered = filtered.filter((d) =>
        d.title?.toLowerCase().includes(search.toLowerCase()) ||
        d.subject_name?.toLowerCase().includes(search.toLowerCase())
      )
    }
    setFilteredDocs(filtered)
    setPage(1)
  }, [search, documents])

  const paginatedDocs = filteredDocs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalPages = Math.ceil(filteredDocs.length / PAGE_SIZE)

  async function handleDelete(docId: number) {
    if (!confirm('Are you sure you want to delete this document?')) return

    try {
      const result = await deleteSystemDocument(docId)
      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('Document deleted successfully')
        await loadDocuments()
      }
    } catch (error) {
      setMessage('Error deleting document')
    }
  }

  const getFileIcon = (fileType: string) => {
    const type = fileType?.toLowerCase() || 'pdf'
    if (type.includes('pdf')) return '📄'
    if (type.includes('doc')) return '📝'
    if (type.includes('ppt')) return '🎯'
    if (type.includes('xls')) return '📊'
    return '📎'
  }

  const getFileUrl = (doc: any) => {
    if (!doc) return ''
    // If file field contains full URL, use it
    if (doc.file && doc.file.startsWith('http')) return doc.file
    // If file field contains path, construct full URL
    if (doc.file) return `${API_BASE_URL}${doc.file}`
    // Fallback: construct URL from file_path
    if (doc.file_path) return `${API_BASE_URL}/media/documents/${doc.file_path}`
    return ''
  }

  const handleDownloadDocument = (doc: any) => {
    const url = getFileUrl(doc)
    if (url) {
      window.open(url, '_blank')
    }
  }

  return (
    <section className="space-y-4 rounded-lg border border-noir-border bg-noir-card p-6">
      {message && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-400">
          {message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-white" />
          <h2 className="text-lg font-semibold text-white">Documents & RAG Management</h2>
          <span className="text-xs text-noir-muted">({documents.length} documents)</span>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-noir-muted" />
        <input
          type="text"
          placeholder="Search by document title or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 pl-10 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
        />
      </div>

      {/* Documents Table */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-noir-muted">Loading...</div>
      ) : (
        <div className="rounded-lg border border-noir-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-noir-sidebar border-b border-noir-border">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-white">Document</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Course</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Uploaded By</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Date</th>
                <th className="px-4 py-3 text-left font-semibold text-white">Embedding</th>
                <th className="px-4 py-3 text-right font-semibold text-white">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-noir-border">
              {paginatedDocs.length > 0 ? (
                paginatedDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-noir-sidebar transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getFileIcon(doc.file_type)}</span>
                        <button
                          onClick={() => handleDownloadDocument(doc)}
                          className="font-medium text-blue-400 hover:underline max-w-[200px] truncate text-left hover:text-blue-300 transition text-white"
                          title={doc.title || 'Untitled'}
                        >
                          {doc.title || 'Untitled'}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-white">{doc.subject_name}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                        {doc.file_type || 'PDF'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-noir-muted">{doc.uploaded_by}</td>
                    <td className="px-4 py-3 text-sm text-noir-muted">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-green-500/20 px-2 py-1 text-xs font-medium text-green-400">
                        ✓ Done
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownloadDocument(doc)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-blue-500/20 transition text-blue-400"
                          title="Download document"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id)}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-red-500/20 transition text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-noir-muted">
                    No documents found
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-noir-border bg-noir-sidebar px-4 py-3">
              <p className="text-xs text-noir-muted">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, filteredDocs.length)} of{' '}
                {filteredDocs.length} documents
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="rounded border border-noir-border px-3 py-1 text-xs hover:bg-noir-border disabled:opacity-50 transition text-white"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-xs text-noir-muted">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="rounded border border-noir-border px-3 py-1 text-xs hover:bg-noir-border disabled:opacity-50 transition text-white"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
