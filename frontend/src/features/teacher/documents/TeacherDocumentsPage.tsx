import { useEffect, useState } from 'react'
import { FileText, Plus, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { getMySubjects, type TeacherSubjectItem } from '../../../services/teacherService'
import { DocumentsList } from '../courses/DocumentsList'
import { UploadDocumentModal } from '../courses/UploadDocumentModal'

const ITEMS_PER_PAGE = 5

export function TeacherDocumentsPage() {
  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getMySubjects()
        const subs = result.data ?? []
        setSubjects(subs)
        if (subs.length > 0 && !selectedSubjectId) {
          setSelectedSubjectId(subs[0].id)
        }
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
      </div>
    )
  }

  const selectedCourse = subjects.find((s) => s.id === selectedSubjectId)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Learning Materials</h1>
        <p className="mt-1 text-sm text-noir-muted">Upload and manage course documents and learning materials</p>
      </div>

      {/* Course Selection */}
      <div className="flex items-end gap-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-white mb-2">Select Course</label>
          <select
            value={selectedSubjectId || ''}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value ? Number(e.target.value) : null)
              setPage(1)
            }}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white"
          >
            <option value="">-- Choose a course --</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.subject_name} ({subject.subject_code})
              </option>
            ))}
          </select>
        </div>

        {selectedSubjectId && (
          <button
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
          >
            <Plus className="h-4 w-4" />
            Upload Document
          </button>
        )}
      </div>

      {/* Course Info */}
      {selectedCourse && (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-4">
          <h2 className="font-semibold text-white">{selectedCourse.subject_name}</h2>
          <p className="text-xs text-noir-muted">{selectedCourse.subject_code} • {selectedCourse.active_students_count ?? 0} students</p>
        </div>
      )}

      {/* Documents List */}
      {selectedSubjectId ? (
        <>
          <DocumentsList key={refreshKey} subjectId={selectedSubjectId} />
          <UploadDocumentModal
            isOpen={isUploadOpen}
            onClose={() => setIsUploadOpen(false)}
            onSuccess={() => {
              setIsUploadOpen(false)
              setPage(1)
              setRefreshKey((prev) => prev + 1)
            }}
            defaultSubjectId={selectedSubjectId}
          />
        </>
      ) : (
        <div className="rounded-lg border border-noir-border bg-noir-sidebar p-12 text-center">
          <FileText className="mx-auto h-12 w-12 text-noir-muted" />
          <p className="mt-4 text-sm text-noir-muted">Select a course to view and upload documents</p>
        </div>
      )}

      {/* Helper Info */}
      <div className="rounded-lg border border-white/20 bg-white/10 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-white" />
          <div>
            <h3 className="font-semibold text-white">Document Management Tips</h3>
            <p className="mt-1 text-sm text-noir-muted">
              Upload course materials in PDF, DOCX, or TXT format. Documents are indexed for RAG-based search in student interactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
