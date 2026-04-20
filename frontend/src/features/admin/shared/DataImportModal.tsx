import { useState } from 'react'
import { Upload, X } from 'lucide-react'

interface DataImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (file: File) => Promise<void>
  title: string
  description: string
  acceptedFormat?: string
  isLoading?: boolean
}

export function DataImportModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  description,
  acceptedFormat = '.xlsx,.xls,.csv',
  isLoading = false,
}: DataImportModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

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

    const droppedFiles = e.dataTransfer.files
    if (droppedFiles && droppedFiles[0]) {
      const droppedFile = droppedFiles[0]
      if (isValidFile(droppedFile)) {
        setFile(droppedFile)
        setError(null)
      }
    }
  }

  const isValidFile = (f: File) => {
    const validTypes = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv']
    if (!validTypes.includes(f.type)) {
      setError('Please upload a valid Excel or CSV file')
      return false
    }
    if (f.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB')
      return false
    }
    return true
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile && isValidFile(selectedFile)) {
      setFile(selectedFile)
      setError(null)
    }
  }

  const handleSubmit = async () => {
    if (!file) {
      setError('Please select a file')
      return
    }

    try {
      await onSubmit(file)
      setFile(null)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import data')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 text-sm text-zinc-600">{description}</p>

        {/* File Upload Area */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`rounded-lg border-2 border-dashed p-8 text-center transition ${
            dragActive ? 'border-blue-500 bg-blue-50' : 'border-zinc-300 bg-zinc-50'
          }`}
        >
          {!file ? (
            <>
              <Upload className="mx-auto h-8 w-8 text-zinc-400" />
              <p className="mt-2 text-sm font-medium text-zinc-900">
                Drag and drop your file here
              </p>
              <p className="mt-1 text-xs text-zinc-500">or</p>
              <label className="mt-2 inline-block">
                <span className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700">
                  Click to select file
                </span>
                <input
                  type="file"
                  accept={acceptedFormat}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
              <p className="mt-2 text-xs text-zinc-500">
                Supported formats: {acceptedFormat.replace(/\./g, '').toUpperCase()}
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-zinc-900">{file.name}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {(file.size / 1024).toFixed(2)} KB
              </p>
              <button
                onClick={() => setFile(null)}
                className="mt-3 text-sm text-red-600 hover:text-red-700"
              >
                Remove file
              </button>
            </>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Buttons */}
        <div className="mt-6 flex gap-2">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!file || isLoading}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Importing...' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  )
}
