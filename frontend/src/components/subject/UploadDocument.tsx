import { useState } from 'react'
import { Upload, Loader } from 'lucide-react'

interface UploadDocumentProps {
  canManage: boolean
  subjectLabel: string
  onUpload: (file: File) => Promise<void>
}

export function UploadDocument({ canManage, subjectLabel, onUpload }: UploadDocumentProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)

  if (!canManage) {
    return null
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      await handleFile(files[0])
    }
  }

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (files && files.length > 0) {
      await handleFile(files[0])
    }
  }

  const handleFile = async (file: File) => {
    try {
      setIsLoading(true)
      await onUpload(file)
    } catch (error) {
      console.error('Upload failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold mb-3">Upload Documents to {subjectLabel}</h3>
      <label
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`block p-6 border-2 border-dashed rounded-lg cursor-pointer transition ${
          isDragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input
          type="file"
          onChange={handleChange}
          disabled={isLoading}
          className="hidden"
          accept=".pdf,.doc,.docx,.txt"
        />
        <div className="flex flex-col items-center justify-center">
          {isLoading ? (
            <Loader className="w-8 h-8 text-blue-500 animate-spin mb-2" />
          ) : (
            <Upload className="w-8 h-8 text-gray-400 mb-2" />
          )}
          <p className="text-sm font-medium text-gray-700">
            {isLoading ? 'Uploading...' : 'Drag and drop documents here'}
          </p>
          <p className="text-xs text-gray-500 mt-1">or click to select files</p>
        </div>
      </label>
    </div>
  )
}
