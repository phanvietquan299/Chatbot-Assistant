import { useState, useEffect } from 'react'
import { X, CheckCircle } from 'lucide-react'
import { getAllUsers, type UserItem } from '../../../services/adminService'

interface TeacherAssignModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (teacherIds: number[]) => Promise<void>
  assignedTeacherIds?: number[]
  isLoading?: boolean
}

export function TeacherAssignModal({
  isOpen,
  onClose,
  onSubmit,
  assignedTeacherIds = [],
  isLoading = false,
}: TeacherAssignModalProps) {
  const [teachers, setTeachers] = useState<UserItem[]>([])
  const [selectedTeachers, setSelectedTeachers] = useState<number[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isOpen) {
      loadTeachers()
    }
  }, [isOpen])

  async function loadTeachers() {
    setLoading(true)
    try {
      const res = await getAllUsers({ limit: 1000 })
      const teachersData = (res.data ?? []).filter((u: UserItem) => u.role === 'TEACHER')
      setTeachers(teachersData)
      setSelectedTeachers(assignedTeacherIds)
    } catch (error) {
      console.error('Error loading teachers:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleTeacher = (teacherId: number) => {
    setSelectedTeachers((prev) =>
      prev.includes(teacherId) ? prev.filter((id) => id !== teacherId) : [...prev, teacherId]
    )
  }

  const handleSubmit = async () => {
    try {
      await onSubmit(selectedTeachers)
      setSelectedTeachers([])
      setSearchQuery('')
      onClose()
    } catch (error) {
      console.error('Error assigning teachers:', error)
    }
  }

  if (!isOpen) return null

  const filteredTeachers = teachers.filter(
    (t) =>
      t.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-noir-card border border-noir-border shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-noir-border p-6">
          <h2 className="text-lg font-semibold text-white">Assign Teachers</h2>
          <button onClick={onClose} className="text-noir-muted hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-noir-border p-4">
          <input
            type="text"
            placeholder="Search teachers by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
          />
        </div>

        {/* Teachers List */}
        <div className="max-h-96 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-noir-muted">Loading teachers...</div>
          ) : filteredTeachers.length > 0 ? (
            <div className="space-y-2 p-4">
              {filteredTeachers.map((teacher) => (
                <button
                  key={teacher.id}
                  onClick={() => handleToggleTeacher(teacher.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selectedTeachers.includes(teacher.id)
                      ? 'border-white bg-noir-sidebar'
                      : 'border-noir-border hover:bg-noir-sidebar/50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-white">{teacher.full_name}</p>
                      <p className="text-xs text-noir-muted">{teacher.email}</p>
                    </div>
                    {selectedTeachers.includes(teacher.id) && (
                      <CheckCircle className="h-5 w-5 text-white flex-shrink-0" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8 text-noir-muted">No teachers found</div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-noir-border bg-noir-sidebar p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-noir-border text-white px-4 py-2 text-sm font-medium hover:bg-noir-card transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || selectedTeachers.length === 0}
            className="flex-1 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50"
          >
            {isLoading ? 'Assigning...' : `Assign (${selectedTeachers.length})`}
          </button>
        </div>
      </div>
    </div>
  )
}
