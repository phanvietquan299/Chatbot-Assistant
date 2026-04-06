import { useDeferredValue, useEffect, useMemo, useState, useTransition, type FormEvent } from 'react'
import { PencilLine, Plus, Search, Trash2, Upload, FileText } from 'lucide-react'
import { API_BASE_URL } from '../../lib/auth'
import { apiDelete, apiGet, apiUploadWithProgress } from '../../lib/dashboardApi'
import { PaginationControls, SearchField, SectionCard, StatCard } from '../../components/admin/AdminDashboardParts'

interface SubjectItem {
  id: number
  subject_code: string
  subject_name: string
}

interface DocumentItem {
  id: number
  subject: number
  title: string
  description?: string | null
  file?: string | null
  file_path?: string
  file_type: string
  file_size?: number | null
  created_at: string
  updated_at: string
}

interface DocumentsPageProps {
  onDocumentsChanged?: () => Promise<void> | void
}

type DocumentFormValue = {
  title: string
  description: string
  fileType: string
}

type DocumentType = 'LECTURE' | 'ASSIGNMENT' | 'EXAM' | 'REFERENCE' | 'OTHER'

const EMPTY_FORM: DocumentFormValue = {
  title: '',
  description: '',
  fileType: 'REFERENCE',
}

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  LECTURE: 'Lecture',
  ASSIGNMENT: 'Assignment',
  EXAM: 'Exam',
  REFERENCE: 'Reference',
  OTHER: 'Other',
}

export function DocumentsPage({ onDocumentsChanged }: DocumentsPageProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [loadingSubjects, setLoadingSubjects] = useState(false)
  const [loadingDocuments, setLoadingDocuments] = useState(false)
  const [refreshingDocuments, setRefreshingDocuments] = useState(false)
  const [message, setMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [isPaging, startPagingTransition] = useTransition()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentItem | null>(null)
  const [formValue, setFormValue] = useState<DocumentFormValue>(EMPTY_FORM)
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const pageSize = 8

  useEffect(() => {
    void loadSubjects()
  }, [])

  useEffect(() => {
    if (selectedSubjectId) {
      void loadDocuments(selectedSubjectId)
    }
  }, [selectedSubjectId])

  useEffect(() => {
    setCurrentPage(1)
  }, [selectedSubjectId, deferredSearchQuery])

  async function loadSubjects() {
    setLoadingSubjects(true)
    const result = await apiGet<SubjectItem[]>('/subjects/manage/')
    const nextSubjects = result.data ?? []
    setSubjects(nextSubjects)
    setMessage(result.error ?? '')
    setLoadingSubjects(false)

    if (!selectedSubjectId && nextSubjects.length > 0) {
      setSelectedSubjectId(String(nextSubjects[0].id))
    }

    if (onDocumentsChanged) {
      await onDocumentsChanged()
    }
  }

  async function loadDocuments(subjectId: string, options?: { quiet?: boolean }) {
    if (options?.quiet) {
      setRefreshingDocuments(true)
    } else {
      setLoadingDocuments(true)
    }

    const result = await apiGet<DocumentItem[]>(`/documents/uploads/?subject_id=${subjectId}`)
    setDocuments(result.data ?? [])
    setMessage(result.error ?? '')
    setLoadingDocuments(false)
    setRefreshingDocuments(false)

    if (onDocumentsChanged) {
      await onDocumentsChanged()
    }
  }

  const selectedSubject = useMemo(
    () => subjects.find((subject) => String(subject.id) === selectedSubjectId) ?? null,
    [selectedSubjectId, subjects],
  )

  const filteredDocuments = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase()
    return documents
      .filter((document) => {
        if (!query) {
          return true
        }

        return [document.title, document.description ?? '', document.file_type, document.file_path ?? ''].join(' ').toLowerCase().includes(query)
      })
      .slice()
      .sort((left, right) => right.created_at.localeCompare(left.created_at))
  }, [documents, deferredSearchQuery])

  const pageCount = Math.max(1, Math.ceil(filteredDocuments.length / pageSize))

  const paginatedDocuments = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize
    return filteredDocuments.slice(startIndex, startIndex + pageSize)
  }, [currentPage, filteredDocuments])

  useEffect(() => {
    setCurrentPage((current) => Math.min(current, pageCount))
  }, [pageCount])

  const stats = useMemo(
    () => ({
      totalSubjects: subjects.length,
      documentsCount: documents.length,
      withFiles: documents.filter((document) => Boolean(document.file)).length,
    }),
    [documents, subjects],
  )

  function openCreateModal() {
    if (!selectedSubject) {
      setMessage('Select a subject first.')
      return
    }

    setEditingDocument(null)
    setFormValue(EMPTY_FORM)
    setFile(null)
    setModalOpen(true)
  }

  function openEditModal(document: DocumentItem) {
    setEditingDocument(document)
    setFormValue({
      title: document.title,
      description: document.description ?? '',
      fileType: document.file_type,
    })
    setFile(null)
    setModalOpen(true)
  }

  async function submitDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedSubject) {
      setMessage('Select a subject first.')
      return
    }

    if (!formValue.title.trim()) {
      setMessage('Document title is required.')
      return
    }

    if (!editingDocument && !file) {
      setMessage('Choose a file to upload.')
      return
    }

    setSubmitting(true)
    setMessage('')
    setUploadProgress(0)

    const formData = new FormData()
    formData.append('subject', String(selectedSubject.id))
    formData.append('title', formValue.title.trim())
    formData.append('description', formValue.description.trim())
    formData.append('file_type', formValue.fileType)

    if (file) {
      formData.append('file', file)
    }

    const path = editingDocument ? `/documents/uploads/${editingDocument.id}/` : '/documents/uploads/'

    // Use XHR with progress for uploads; fallback to fetch for PATCH (metadata-only edit)
    if (editingDocument && !file) {
      // Metadata-only edit: no file, no progress needed
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${localStorage.getItem('authToken') ?? ''}` },
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setMessage(data?.error || data?.detail || `Request failed: ${response.status}`)
        setSubmitting(false)
        return
      }
    } else {
      // File upload: use XHR with progress
      const result = await apiUploadWithProgress<unknown>(path, formData, setUploadProgress)

      if (result.error) {
        setMessage(result.error)
        setSubmitting(false)
        setUploadProgress(0)
        return
      }
    }

    setModalOpen(false)
    setEditingDocument(null)
    setFormValue(EMPTY_FORM)
    setFile(null)
    setUploadProgress(0)
    await loadDocuments(String(selectedSubject.id), { quiet: true })
    setMessage(editingDocument ? 'Document updated successfully.' : 'Document uploaded successfully.')
    setSubmitting(false)
  }

  async function handleDeleteDocument(documentId: number) {
    const previousDocuments = documents
    setDocuments((current) => current.filter((document) => document.id !== documentId))

    const result = await apiDelete<null>(`/documents/uploads/${documentId}/`)
    if (result.error) {
      setDocuments(previousDocuments)
      setMessage(result.error)
      return
    }

    setMessage('Document deleted.')
  }

  const selectedLabel = selectedSubject ? `${selectedSubject.subject_code} - ${selectedSubject.subject_name}` : 'Select a subject'

  return (
    <section className="flex h-full min-h-0 flex-col gap-6 text-slate-900">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Architect Admin</p>
          <h2 className="mt-2 text-[2.1rem] font-black tracking-tight text-slate-950 sm:text-[2.45rem]">Documents</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Chọn một subject để xem toàn bộ tài liệu hiện có, sau đó upload, sửa hoặc xoá file ngay tại đây.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(37,99,235,0.22)] transition hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" />
            Upload Document
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Subjects" value={stats.totalSubjects} hint="Tất cả subject trong hệ thống" tone="blue" icon={FileText} />
        <StatCard label="Documents" value={stats.documentsCount} hint="Số file của subject đang chọn" tone="emerald" icon={Upload} />
        <StatCard label="With files" value={stats.withFiles} hint="Tài liệu đã có file đính kèm" tone="amber" icon={Search} />
      </div>

      {message ? <p className="text-sm text-slate-500">{message}</p> : null}
      {loadingSubjects ? <p className="text-sm text-slate-500">Loading subjects...</p> : null}
      {refreshingDocuments ? <p className="text-sm text-slate-400">Refreshing documents...</p> : null}
      {isPaging ? <p className="text-xs text-slate-400">Changing page...</p> : null}

      <SectionCard className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm font-medium text-slate-700 lg:max-w-md">
            Subject
            <select
              value={selectedSubjectId}
              onChange={(event) => setSelectedSubjectId(event.target.value)}
              className="h-11 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none transition focus:border-blue-200 focus:bg-white"
            >
              <option value="">Select a subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_code} - {subject.subject_name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-3">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search documents..." />
          </div>
        </div>

        <div className="border-b border-slate-100 px-5 py-4 text-sm text-slate-500">
          {selectedLabel}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-[0.18em] text-slate-400">
              <tr>
                <th className="px-5 py-4 font-medium">Title</th>
                <th className="px-5 py-4 font-medium">Type</th>
                <th className="px-5 py-4 font-medium">File</th>
                <th className="px-5 py-4 font-medium">Updated</th>
                <th className="px-5 py-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!selectedSubjectId ? (
                <tr>
                  <td className="px-5 py-6 text-slate-500" colSpan={5}>
                    Choose a subject to view its documents.
                  </td>
                </tr>
              ) : loadingDocuments && documents.length === 0 ? (
                <tr>
                  <td className="px-5 py-6 text-slate-500" colSpan={5}>
                    Loading documents...
                  </td>
                </tr>
              ) : paginatedDocuments.length > 0 ? (
                paginatedDocuments.map((document) => (
                  <tr key={document.id} className="border-t border-slate-100 transition hover:bg-blue-50/50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-950">{document.title}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{document.description || 'No description provided.'}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.22em] text-slate-700">
                        {DOCUMENT_TYPE_LABELS[document.file_type as DocumentType] ?? document.file_type}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <div className="max-w-[16rem] truncate">{document.file_path || document.file || 'No file'}</div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{new Date(document.updated_at || document.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {document.file ? (
                          <a
                            href={document.file.startsWith('http') ? document.file : `${API_BASE_URL}${document.file}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                          >
                            Open
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEditModal(document)}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                        >
                          <PencilLine className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void handleDeleteDocument(document.id)
                          }}
                          className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="px-5 py-6 text-slate-500" colSpan={5}>
                    No documents found for this subject.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          pageCount={pageCount}
          totalItems={filteredDocuments.length}
          pageSize={pageSize}
          onPageChange={(page) => {
            startPagingTransition(() => {
              setCurrentPage(Math.min(Math.max(page, 1), pageCount))
            })
          }}
        />
      </SectionCard>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[1.6rem] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.2)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-blue-700/80">Documents</p>
                <h2 className="mt-2 text-xl font-bold text-slate-950">{editingDocument ? 'Edit document' : 'Upload document'}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false)
                  setEditingDocument(null)
                  setFile(null)
                  setFormValue(EMPTY_FORM)
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-slate-300 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <form className="mt-5 space-y-4" onSubmit={submitDocument}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Title</span>
                <input
                  value={formValue.title}
                  onChange={(event) => setFormValue((current) => ({ ...current, title: event.target.value }))}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
                  placeholder="Lecture 01"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
                <textarea
                  value={formValue.description}
                  onChange={(event) => setFormValue((current) => ({ ...current, description: event.target.value }))}
                  className="min-h-24 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-300"
                  placeholder="Short description"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Document type</span>
                <select
                  value={formValue.fileType}
                  onChange={(event) => setFormValue((current) => ({ ...current, fileType: event.target.value }))}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-slate-300"
                >
                  {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">File</span>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
                />
                <p className="mt-2 text-xs text-slate-500">PDF, DOCX, TXT. Leave blank when editing if you only want to change metadata.</p>
              </label>

              {submitting && uploadProgress > 0 ? (
                <div className="mb-4">
                  <div className="mb-1 flex items-center justify-between text-xs font-medium text-blue-600">
                    <span>Uploading...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false)
                    setEditingDocument(null)
                    setFile(null)
                    setFormValue(EMPTY_FORM)
                    setUploadProgress(0)
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 min-w-[9rem] items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    uploadProgress > 0 ? (
                      <span className="flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        {uploadProgress}%
                      </span>
                    ) : 'Saving...'
                  ) : editingDocument ? (
                    'Save changes'
                  ) : (
                    'Upload document'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  )
}