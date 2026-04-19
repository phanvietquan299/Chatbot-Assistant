import { useState, useEffect } from 'react'
import { X, Plus, Trash2, CheckCircle, Upload } from 'lucide-react'
import { getAllUsers, type UserItem } from '../../../services/adminService'

interface StudentAssignModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (studentEmails: string[]) => Promise<void>
  enrolledEmails?: string[]
  isLoading?: boolean
}

export function StudentAssignModal({
  isOpen,
  onClose,
  onSubmit,
  enrolledEmails = [],
  isLoading = false,
}: StudentAssignModalProps) {
  const [tab, setTab] = useState<'existing' | 'bulk'>('existing')
  const [students, setStudents] = useState<UserItem[]>([])
  const [selectedStudents, setSelectedStudents] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [bulkEmails, setBulkEmails] = useState('')
  const [bulkError, setBulkError] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen && tab === 'existing') {
      loadStudents()
    }
  }, [isOpen, tab])

  async function loadStudents() {
    setLoading(true)
    try {
      const res = await getAllUsers({ limit: 1000 })
      const studentsData = (res.data ?? []).filter((u: UserItem) => u.role === 'STUDENT')
      setStudents(studentsData)
      setSelectedStudents(enrolledEmails.filter((e) => studentsData.some((s) => s.email === e)))
    } catch (error) {
      console.error('Error loading students:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStudent = (email: string) => {
    setSelectedStudents((prev) => (prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]))
  }

  const handleBulkSubmit = async () => {
    setBulkError(null)
    const emails = bulkEmails
      .split('\n')
      .map((e) => e.trim())
      .filter((e) => e.length > 0)

    // Validate emails
    const invalidEmails = emails.filter((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    if (invalidEmails.length > 0) {
      setBulkError(`Invalid emails: ${invalidEmails.join(', ')}`)
      return
    }

    try {
      await onSubmit(emails)
      setBulkEmails('')
      setSelectedStudents([])
      setSearchQuery('')
      onClose()
    } catch (error) {
      setBulkError(error instanceof Error ? error.message : 'Failed to add students')
    }
  }

  const handleExistingSubmit = async () => {
    try {
      await onSubmit(selectedStudents)
      setBulkEmails('')
      setSelectedStudents([])
      setSearchQuery('')
      onClose()
    } catch (error) {
      console.error('Error assigning students:', error)
    }
  }

  if (!isOpen) return null

  const filteredStudents = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-noir-card border border-noir-border shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-noir-border p-6">
          <h2 className="text-lg font-semibold text-white">Add Students</h2>
          <button onClick={onClose} className="text-noir-muted hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-noir-border">
          <button
            onClick={() => setTab('existing')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition ${
              tab === 'existing' ? 'border-b-2 border-white text-white' : 'text-noir-muted hover:text-white'
            }`}
          >
            From System
          </button>
          <button
            onClick={() => setTab('bulk')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition ${
              tab === 'bulk' ? 'border-b-2 border-white text-white' : 'text-noir-muted hover:text-white'
            }`}
          >
            Bulk Import
          </button>
        </div>

        {/* Content */}
        {tab === 'existing' ? (
          <>
            {/* Search */}
            <div className="border-b border-noir-border p-4">
              <input
                type="text"
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
              />
            </div>

            {/* Students List */}
            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-noir-muted">Loading students...</div>
              ) : filteredStudents.length > 0 ? (
                <div className="space-y-2 p-4">
                  {filteredStudents.map((student) => (
                    <button
                      key={student.id}
                      onClick={() => handleToggleStudent(student.email)}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        selectedStudents.includes(student.email)
                          ? 'border-white bg-noir-sidebar'
                          : 'border-noir-border hover:bg-noir-sidebar/50'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium text-white">{student.full_name}</p>
                          <p className="text-xs text-noir-muted">{student.email}</p>
                        </div>
                        {selectedStudents.includes(student.email) && (
                          <CheckCircle className="h-5 w-5 text-white flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center py-8 text-noir-muted">No students found</div>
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
                onClick={handleExistingSubmit}
                disabled={isLoading || selectedStudents.length === 0}
                className="flex-1 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50"
              >
                {isLoading ? 'Adding...' : `Add (${selectedStudents.length})`}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Bulk Import */}
            <div className="space-y-4 p-6">
              <div>
                <label className="block text-sm font-medium text-white mb-2">Paste emails (one per line)</label>
                <textarea
                  value={bulkEmails}
                  onChange={(e) => {
                    setBulkEmails(e.target.value)
                    setBulkError(null)
                  }}
                  placeholder="student1@example.com&#10;student2@example.com&#10;student3@example.com"
                  className="w-full h-32 rounded-lg border border-noir-border bg-noir-sidebar px-3 py-2 text-sm text-white placeholder-noir-muted focus:outline-none focus:ring-2 focus:ring-white"
                />
                {bulkError && <p className="mt-2 text-xs text-red-500">{bulkError}</p>}
              </div>

              <div className="rounded-lg bg-noir-sidebar p-3 text-xs text-noir-muted">
                <p className="font-medium text-white mb-2">✓ Tips:</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>Enter one email per line</li>
                  <li>Invalid emails will be skipped</li>
                  <li>Duplicates will be added only once</li>
                </ul>
              </div>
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
                onClick={handleBulkSubmit}
                disabled={isLoading || !bulkEmails.trim()}
                className="flex-1 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Upload className="h-4 w-4" />
                {isLoading ? 'Adding...' : 'Add All'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
