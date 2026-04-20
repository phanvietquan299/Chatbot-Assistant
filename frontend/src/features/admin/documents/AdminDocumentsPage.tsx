import { useState, useEffect } from 'react'
import { FileText, Trash2, Plus, ChevronLeft, ChevronRight, Upload, X, Search, Download } from 'lucide-react'
import { getAllSubjects, getDocuments, deleteSystemDocument, uploadDocument } from '../../../services/adminService'
import { API_BASE_URL } from '../../../shared/lib/auth'
import { DeleteConfirmModal } from '../shared/DeleteConfirmModal'
import { Toast } from '../../../shared/components/Toast'
import { useToast } from '../../../shared/hooks/useToast'
import type { SubjectItem } from '../../../services/adminService'

const ITEMS_PER_PAGE = 5

export function AdminDocumentsPage() {
  const [courses, setCourses] = useState<SubjectItem[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null)
  const [documents, setDocuments] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isLoadingAction, setIsLoadingAction] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; title: string } | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [uploadLoading, setUploadLoading] = useState(false)
  const { toasts, removeToast, success, error } = useToast()

  useEffect(() => {
    async function loadCourses() {
      setLoading(true)
      try {
        const res = await getAllSubjects({ limit: 1000 })
        setCourses(res.data ?? [])
      } catch (error) {
        console.error('Error loading courses:', error)
      } finally {
        setLoading(false)
      }
    }

    loadCourses()
  }, [])

  const handleSelectCourse = async (courseId: number) => {
    setSelectedCourseId(courseId)
    setPage(1)
    setShowAddForm(false)
    setUploadFiles([])
    try {
      const res = await getDocuments(String(courseId))
      setDocuments(res.data ?? [])
    } catch (error) {
      console.error('Error loading documents:', error)
    }
  }

  const getFileUrl = (doc: any) => {
    if (!doc) return ''
    if (doc.file && doc.file.startsWith('http')) return doc.file
    if (doc.file) return `${API_BASE_URL}${doc.file}`
    if (doc.file_path) return `${API_BASE_URL}/media/documents/${doc.file_path}`
    return ''
  }

  const handleOpenDocument = (doc: any) => {
    const url = getFileUrl(doc)
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  const handleAddDocuments = async () => {
    if (uploadFiles.length === 0 || !selectedCourseId) {
      error('Please select at least one file')
      return
    }

    setUploadLoading(true)
    try {
      let successCount = 0
      let failureCount = 0
      const failedFiles: string[] = []

      // Upload each file sequentially
      for (const file of uploadFiles) {
        try {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('title', file.name.replace(/\.[^/.]+$/, ''))
          formData.append('subject', String(selectedCourseId))

          const result = await uploadDocument(formData)
          if (result.error) {
            console.error(`Error uploading ${file.name}:`, result.error)
            failureCount++
            failedFiles.push(`${file.name}: ${result.error}`)
          } else {
            successCount++
          }
        } catch (err) {
          console.error(`Error uploading ${file.name}:`, err)
          failureCount++
          failedFiles.push(file.name)
        }
      }

      // Reload documents
      const res = await getDocuments(String(selectedCourseId))
      setDocuments(res.data ?? [])
      setShowAddForm(false)
      setUploadFiles([])
      setPage(1)

      // Show success message
      if (failureCount === 0) {
        success(`Successfully uploaded ${successCount} file(s)`)
      } else if (successCount > 0) {
        error(`Uploaded ${successCount} file(s), ${failureCount} failed: ${failedFiles.join('; ')}`)
      } else {
        error(`Failed to upload ${failureCount} file(s): ${failedFiles.join('; ')}`)
      }
    } catch (err) {
      console.error('Error uploading documents:', err)
      error('Error uploading documents. Please try again.')
    } finally {
      setUploadLoading(false)
    }
  }

  const handleRemoveFile = (index: number) => {
    setUploadFiles(uploadFiles.filter((_, i) => i !== index))
  }

  const handleDeleteDocument = (docId: number, title: string) => {
    setDeleteTarget({ id: docId, title })
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsLoadingAction(true)
    try {
      await deleteSystemDocument(deleteTarget.id)
      if (selectedCourseId) {
        const res = await getDocuments(String(selectedCourseId))
        setDocuments(res.data ?? [])
      }
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
      success('Document deleted successfully')
    } catch (err) {
      console.error('Error deleting document:', err)
      error('Failed to delete document')
    } finally {
      setIsLoadingAction(false)
    }
  }

  const selectedCourse = courses.find((c) => c.id === selectedCourseId)
  const filteredDocuments = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.file_type.toLowerCase().includes(searchQuery.toLowerCase())
  )
  const paginatedDocuments = filteredDocuments.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)
  const totalPages = Math.ceil(filteredDocuments.length / ITEMS_PER_PAGE)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Documents Management</h1>
        <p className="mt-1 text-sm text-noir-muted">Select a course to view its documents</p>
      </div>

      {/* Course Selection */}
      <div>
        <label className="block text-sm font-medium text-white mb-2">Select Course</label>
        <select
          value={selectedCourseId || ''}
          onChange={(e) => handleSelectCourse(parseInt(e.target.value))}
          className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
        >
          <option value="">-- Choose a course --</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.subject_name} ({course.subject_code})
            </option>
          ))}
        </select>
      </div>

      {/* Course Info */}
      {selectedCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
          <h2 className="font-semibold text-white">{selectedCourse.subject_name}</h2>
          <p className="text-xs text-noir-muted">{selectedCourse.subject_code}</p>
        </div>
      )}

      {/* Add Documents Form */}
      {selectedCourseId && showAddForm && (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6 space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">Add Documents</h3>
            <button
              onClick={() => {
                setShowAddForm(false)
                setUploadFiles([])
              }}
              className="text-noir-muted hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-2">Select Files</label>
            <input
              type="file"
              multiple
              onChange={(e) => setUploadFiles(Array.from(e.target.files ?? []))}
              className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-white file:text-noir-bg"
            />
            <p className="mt-2 text-xs text-noir-muted">You can select multiple files at once. Supported formats: PDF, DOCX, TXT, PPTX</p>
          </div>

          {/* Selected Files List */}
          {uploadFiles.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-white">{uploadFiles.length} file(s) selected:</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {uploadFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-3">
                    <div className="flex-1">
                      <p className="text-sm text-white">{file.name}</p>
                      <p className="text-xs text-noir-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button
                      onClick={() => handleRemoveFile(idx)}
                      className="text-red-400 hover:text-red-300 ml-2"
                      disabled={uploadLoading}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              onClick={handleAddDocuments}
              disabled={uploadLoading || uploadFiles.length === 0}
              className="flex-1 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Upload className="h-4 w-4" />
              {uploadLoading ? 'Uploading...' : `Upload ${uploadFiles.length > 0 ? `(${uploadFiles.length})` : ''}`}
            </button>
            <button
              onClick={() => {
                setShowAddForm(false)
                setUploadFiles([])
              }}
              className="flex-1 rounded-lg border border-noir-border text-white px-4 py-2 text-sm font-medium hover:bg-noir-card transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Documents List */}
      {selectedCourseId ? (
        <div className="rounded-lg border border-noir-border bg-noir-card p-6">
          <div className="mb-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
                <FileText className="h-5 w-5" />
                Documents ({filteredDocuments.length} of {documents.length})
              </h3>
              {!showAddForm && (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-3 py-2 text-xs font-medium hover:bg-noir-muted transition"
                >
                  <Plus className="h-4 w-4" />
                  Add Document
                </button>
              )}
            </div>

            {/* Search Bar */}
            {documents.length > 0 && (
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-noir-muted" />
                <input
                  type="text"
                  placeholder="Search by title or file type..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setPage(1)
                  }}
                  className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-4 py-2 pl-9 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
                />
              </div>
            )}
          </div>

          {paginatedDocuments.length > 0 ? (
            <div className="space-y-2">
              {paginatedDocuments.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between rounded-lg border border-noir-border bg-noir-sidebar p-4 hover:bg-noir-border transition">
                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => handleOpenDocument(doc)}
                      className="font-medium text-left text-white hover:underline"
                      title={doc.title}
                    >
                      {doc.title}
                    </button>
                    <div className="mt-1 flex items-center gap-3 text-xs text-noir-muted">
                      <span>{doc.file_type}</span>
                      <span>{new Date(doc.created_at).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenDocument(doc)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-blue-400 hover:bg-blue-500/20 transition"
                      title="Open document"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(doc.id, doc.title)}
                      className="text-red-400 hover:text-red-300 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-noir-muted">{searchQuery ? 'No documents match your search' : 'No documents in this course'}</p>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-noir-border pt-4">
              <p className="text-xs text-noir-muted">
                Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, filteredDocuments.length)} of{' '}
                {filteredDocuments.length} documents
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-3 py-1 text-xs text-noir-muted">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="rounded border border-noir-border px-2 py-1 text-white hover:bg-noir-card disabled:opacity-50 transition"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-8 text-center">
          <FileText className="mx-auto h-12 w-12 text-noir-muted" />
          <p className="mt-3 text-sm text-noir-muted">Select a course to view its documents</p>
        </div>
      )}

      {/* Toast Notifications */}
      <Toast toasts={toasts} onRemove={removeToast} />

      {/* Delete Modal */}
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
        isLoading={isLoadingAction}
      />
    </div>
  )
}
