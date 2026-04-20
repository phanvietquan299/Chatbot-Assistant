import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import type { SubjectItem, CreateSubjectPayload, UserItem } from '../../../services/adminService'

interface CourseFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CreateSubjectPayload) => Promise<void>
  initialData?: SubjectItem | null
  teachers?: UserItem[]
  isLoading?: boolean
}

export function CourseFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  teachers = [],
  isLoading = false,
}: CourseFormModalProps) {
  const currentYear = new Date().getFullYear()
  const defaultSchoolYear = `${currentYear}-${currentYear + 1}`
  
  const [formData, setFormData] = useState<CreateSubjectPayload>({
    subject_code: '',
    subject_name: '',
    credits: undefined,
    school_year: defaultSchoolYear,
    status: 'OPEN',
    is_active: true,
    teachers: [],
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (initialData) {
      setFormData({
        subject_code: initialData.subject_code,
        subject_name: initialData.subject_name,
        credits: initialData.credits,
        school_year: initialData.school_year,
        status: initialData.status ?? 'OPEN',
        is_active: initialData.is_active ?? true,
        teachers: initialData.teachers ?? [],
      })
    } else {
      setFormData({
        subject_code: '',
        subject_name: '',
        credits: undefined,
        school_year: defaultSchoolYear,
        status: 'OPEN',
        is_active: true,
        teachers: [],
      })
    }
    setErrors({})
  }, [initialData, isOpen])

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.subject_code.trim()) {
      newErrors.subject_code = 'Subject code is required'
    }

    if (!formData.subject_name.trim()) {
      newErrors.subject_name = 'Subject name is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    try {
      await onSubmit(formData)
      onClose()
    } catch (error) {
      console.error('Error submitting form:', error)
    }
  }

  const handleTeacherToggle = (teacherId: number) => {
    const teachers = formData.teachers ?? []
    const updated = teachers.includes(teacherId)
      ? teachers.filter((id) => id !== teacherId)
      : [...teachers, teacherId]
    setFormData({ ...formData, teachers: updated })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg my-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">
            {initialData ? 'Edit Course' : 'Create New Course'}
          </h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Subject Code */}
          <div>
            <label className="block text-sm font-medium text-zinc-700">Subject Code</label>
            <input
              type="text"
              value={formData.subject_code}
              onChange={(e) => setFormData({ ...formData, subject_code: e.target.value })}
              disabled={!!initialData}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:bg-zinc-100"
              placeholder="CS101"
            />
            {errors.subject_code && <p className="mt-1 text-xs text-red-600">{errors.subject_code}</p>}
          </div>

          {/* Subject Name */}
          <div>
            <label className="block text-sm font-medium text-zinc-700">Subject Name</label>
            <input
              type="text"
              value={formData.subject_name}
              onChange={(e) => setFormData({ ...formData, subject_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              placeholder="Introduction to Computer Science"
            />
            {errors.subject_name && <p className="mt-1 text-xs text-red-600">{errors.subject_name}</p>}
          </div>

          {/* Credits */}
          <div>
            <label className="block text-sm font-medium text-zinc-700">Credits</label>
            <input
              type="number"
              value={formData.credits ?? ''}
              onChange={(e) => setFormData({ ...formData, credits: e.target.value ? parseInt(e.target.value) : undefined })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              placeholder="3"
              min="1"
              max="10"
            />
          </div>

          {/* School Year */}
          <div>
            <label className="block text-sm font-medium text-zinc-700">School Year</label>
            <input
              type="text"
              value={formData.school_year ?? ''}
              onChange={(e) => setFormData({ ...formData, school_year: e.target.value })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              placeholder="2024-2025"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-zinc-700">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'OPEN' | 'CLOSE' })}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              <option value="OPEN">Open</option>
              <option value="CLOSE">Closed</option>
            </select>
          </div>

          {/* Assign Teachers */}
          {teachers.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-zinc-700">Assign Teachers</label>
              <div className="mt-2 max-h-32 space-y-2 overflow-y-auto rounded-lg border border-zinc-300 p-3">
                {teachers.map((teacher) => (
                  <div key={teacher.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`teacher-${teacher.id}`}
                      checked={(formData.teachers ?? []).includes(teacher.id)}
                      onChange={() => handleTeacherToggle(teacher.id)}
                      className="rounded border-zinc-300"
                    />
                    <label htmlFor={`teacher-${teacher.id}`} className="text-sm text-zinc-700">
                      {teacher.full_name} ({teacher.email})
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active ?? true}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded border-zinc-300"
            />
            <label htmlFor="is_active" className="text-sm font-medium text-zinc-700">
              Active
            </label>
          </div>

          {/* Buttons */}
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? 'Saving...' : initialData ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
