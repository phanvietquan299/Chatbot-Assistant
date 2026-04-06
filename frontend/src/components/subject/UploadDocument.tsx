import { useRef, useState } from 'react'
import { Paperclip, Upload } from 'lucide-react'

interface UploadDocumentProps {
  canManage: boolean
  subjectLabel: string
  onUpload: (file: File) => Promise<void>
}

export function UploadDocument({ canManage, subjectLabel, onUpload }: UploadDocumentProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleUpload() {
    if (!selectedFile) {
      setMessage('Choose a PDF, DOCX, or TXT file first.')
      return
    }

    setLoading(true)
    setMessage('')

    try {
      await onUpload(selectedFile)
      setSelectedFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      setMessage('Document uploaded successfully.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Upload failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 shadow-[0_14px_40px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.35em] text-blue-700/80">Documents</p>
          <h3 className="mt-2 text-lg font-bold text-slate-950">Upload tài liệu</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {canManage ? `Upload tài liệu cho ${subjectLabel}. File sẽ được parse, chunk và đưa vào vector DB.` : 'Chỉ xem tài liệu của môn học này.'}
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-500">PDF / DOCX / TXT</span>
      </div>

      {canManage ? (
        <div className="mt-5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(event) => {
              setSelectedFile(event.target.files?.[0] ?? null)
              setMessage('')
            }}
            className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
          />

          {selectedFile ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <div className="min-w-0">
                <p className="truncate font-medium">{selectedFile.name}</p>
                <p className="text-xs text-slate-500">{selectedFile.type || 'unknown type'}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null)
                  if (fileInputRef.current) {
                    fileInputRef.current.value = ''
                  }
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 transition hover:bg-slate-100"
              >
                <Paperclip className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              void handleUpload()
            }}
            disabled={loading}
            className="inline-flex h-11 items-center justify-center rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Upload className="mr-2 h-4 w-4" />
            {loading ? 'Uploading...' : 'Upload document'}
          </button>
        </div>
      ) : null}

      {message ? <p className="mt-4 text-sm text-slate-500">{message}</p> : null}
    </div>
  )
}