import { useEffect, useState } from 'react'
import { X, Upload, FileText, AlertCircle } from 'lucide-react'
import { uploadDocument } from '../../../services/adminService'
import { getMySubjects, type TeacherSubjectItem } from '../../../services/teacherService'
import { Toast } from '../../../shared/components/Toast'
import { useToast } from '../../../shared/hooks/useToast'

interface UploadDocumentModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  defaultSubjectId?: number
}

export function UploadDocumentModal({ isOpen, onClose, onSuccess, defaultSubjectId }: UploadDocumentModalProps) {
  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [selectedSubject, setSelectedSubject] = useState<number | null>(defaultSubjectId ?? null)
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const { toasts, removeToast, success, error: showError } = useToast()

  useEffect(() => {
    async function loadSubjects() {
      const result = await getMySubjects()
      setSubjects(result.data ?? [])
    }

    if (isOpen) {
      loadSubjects()
      setUploadFiles([])
      setSelectedSubject(defaultSubjectId ?? null)
    }
  }, [isOpen, defaultSubjectId])

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files) {
      const newFiles = Array.from(e.dataTransfer.files).filter((f) => validateFile(f))
      setUploadFiles([...uploadFiles, ...newFiles])
    }
  }

  const validateFile = (f: File): boolean => {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
    if (!allowed.includes(f.type)) {
      showError('Only PDF, DOCX, and TXT files are allowed')
      return false
    }
    if (f.size > 50 * 1024 * 1024) {
      showError('File size must be less than 50MB')
      return false
    }
    return true
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).filter((f) => validateFile(f))
      setUploadFiles([...uploadFiles, ...newFiles])
    }
  }

  const removeFile = (index: number) => {
    setUploadFiles(uploadFiles.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedSubject) {
      showError('Please select a subject')
      return
    }

    if (uploadFiles.length === 0) {
      showError('Please select at least one file')
      return
    }

    setUploading(true)
    let successCount = 0
    let failureCount = 0
    const failedFiles: string[] = []

    try {
      // Upload each file sequentially
      for (const file of uploadFiles) {
        try {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('title', file.name.replace(/\.[^/.]+$/, ''))
          formData.append('subject', String(selectedSubject))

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

      // Show result message
      if (failureCount === 0) {
        success(`Successfully uploaded ${successCount} file(s)`)
        onSuccess()
        onClose()
      } else if (successCount > 0) {
        success(`Uploaded ${successCount} file(s) with ${failureCount} failure(s):\n${failedFiles.join('\n')}`)
      } else {
        showError(`Failed to upload files:\n${failedFiles.join('\n')}`)
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-lg rounded-lg border border-noir-border bg-noir-card shadow-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-noir-border px-6 py-4">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-400" />
              <h2 className="text-lg font-semibold text-white">Upload Documents</h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-noir-muted hover:bg-noir-sidebar transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            {/* Subject Selection */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">Subject *</label>
              <select
                value={selectedSubject || ''}
                onChange={(e) => setSelectedSubject(e.target.value ? Number(e.target.value) : null)}
                disabled={!!defaultSubjectId}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-50 disabled:cursor-not-allowed"
                required
              >
                <option value="">Select a subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.subject_name} ({subject.subject_code})
                  </option>
                ))}
              </select>
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-medium text-white mb-2">Files (PDF, DOCX, TXT) *</label>
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`rounded-lg border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? 'border-blue-400 bg-blue-500/20'
                    : uploadFiles.length > 0
                    ? 'border-green-500/50 bg-green-500/10'
                    : 'border-noir-border bg-noir-sidebar hover:border-noir-muted'
                }`}
              >
                <Upload className="mx-auto h-8 w-8 text-noir-muted" />
                <p className="mt-2 text-sm font-medium text-white">Drop files here or click to select</p>
                <p className="mt-1 text-xs text-noir-muted">Max 50 MB per file</p>
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.docx,.txt"
                  multiple
                  className="hidden"
                  id="file-input"
                />
                <label
                  htmlFor="file-input"
                  className="mt-3 inline-block rounded-lg bg-blue-600/20 px-4 py-2 text-xs font-medium text-blue-400 hover:bg-blue-600/30 cursor-pointer transition"
                >
                  Select Files
                </label>
              </div>
            </div>

            {/* File List */}
            {uploadFiles.length > 0 && (
              <div className="rounded-lg bg-noir-sidebar p-3 space-y-2">
                <p className="text-xs font-medium text-noir-muted">Files to upload ({uploadFiles.length})</p>
                {uploadFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileText className="h-3 w-3 text-blue-400 flex-shrink-0" />
                      <span className="text-white truncate">{file.name}</span>
                      <span className="text-noir-muted flex-shrink-0">({(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="ml-2 text-red-400 hover:text-red-300 transition"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-noir-border bg-noir-sidebar px-4 py-2 text-sm font-medium text-white hover:bg-noir-border transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading || uploadFiles.length === 0}
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {uploading ? 'Uploading...' : `Upload (${uploadFiles.length})`}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Toast Notifications */}
      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  )
}
