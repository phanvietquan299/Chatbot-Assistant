import { useEffect, useState, useCallback } from 'react'
import { Trash2, Users, Plus, Search } from 'lucide-react'
import {
  getAllSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  type SubjectItem,
  type CreateSubjectPayload,
} from '../../../services/adminService'

const PAGE_SIZE = 15

export function CoursesList() {
  const [courses, setCourses] = useState<SubjectItem[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSE'>('ALL')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<CreateSubjectPayload>({
    subject_code: '',
    subject_name: '',
    credits: 3,
    status: 'OPEN',
  })

  const loadCourses = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getAllSubjects({ limit: 1000 })
      setCourses(result.data ?? [])
    } catch (error) {
      setMessage('Error loading courses')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCourses()
    
    // Reload courses when tab becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadCourses()
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [loadCourses])

  // Filter courses
  let filteredCourses = courses
  if (search) {
    filteredCourses = filteredCourses.filter(
      (c) =>
        c.subject_code.toLowerCase().includes(search.toLowerCase()) ||
        c.subject_name.toLowerCase().includes(search.toLowerCase())
    )
  }
  if (statusFilter !== 'ALL') {
    filteredCourses = filteredCourses.filter((c) => c.status === statusFilter)
  }

  const paginatedCourses = filteredCourses.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const totalPages = Math.ceil(filteredCourses.length / PAGE_SIZE)

  async function handleCreate() {
    if (!formData.subject_code || !formData.subject_name) {
      setMessage('Code and name are required')
      return
    }

    try {
      const result = await createSubject(formData)
      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('Course created successfully')
        setFormData({ subject_code: '', subject_name: '', credits: 3, status: 'OPEN' })
        setShowForm(false)
        await loadCourses()
      }
    } catch (error) {
      setMessage('Error creating course')
    }
  }

  async function handleDelete(courseId: number) {
    if (!confirm('Are you sure you want to delete this course?')) return

    try {
      const result = await deleteSubject(courseId)
      if (result.error) {
        setMessage(result.error)
      } else {
        setMessage('Course deleted successfully')
        setSelectedCourseId(null)
        await loadCourses()
      }
    } catch (error) {
      setMessage('Error deleting course')
    }
  }

  async function toggleStatus(course: SubjectItem) {
    const newStatus = course.status === 'OPEN' ? 'CLOSE' : 'OPEN'
    try {
      const result = await updateSubject(course.id, { status: newStatus })
      if (result.error) {
        setMessage(result.error)
      } else {
        await loadCourses()
      }
    } catch (error) {
      setMessage('Error updating course')
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
          {message}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Courses & Enrollment</h2>
          <p className="text-sm text-zinc-500 mt-1">Manage courses and assign teachers and students</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition"
        >
          <Plus className="h-4 w-4" />
          Create Course
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
          <input
            type="text"
            placeholder="Course Code (e.g., CS101)"
            value={formData.subject_code}
            onChange={(e) => setFormData({ ...formData, subject_code: e.target.value })}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <input
            type="text"
            placeholder="Course Name"
            value={formData.subject_name}
            onChange={(e) => setFormData({ ...formData, subject_name: e.target.value })}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <input
            type="number"
            placeholder="Credits"
            min="1"
            max="6"
            value={formData.credits}
            onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 3 })}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <select
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value as 'OPEN' | 'CLOSE' })}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="OPEN">Open</option>
            <option value="CLOSE">Closed</option>
          </select>
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleCreate}
              className="flex-1 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 transition"
            >
              Create Course
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Course Selection Dropdown */}
      {!loading && courses.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-zinc-900 mb-2">Select a Course</label>
          <select
            value={selectedCourseId || ''}
            onChange={(e) => {
              setSelectedCourseId(e.target.value ? Number(e.target.value) : null)
              setPage(1)
            }}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="">-- Choose a course --</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.subject_code} - {course.subject_name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search by code or name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="flex-1 text-sm outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as any)
            setPage(1)
          }}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="ALL">All Status</option>
          <option value="OPEN">Open</option>
          <option value="CLOSE">Closed</option>
        </select>
      </div>

      {/* Courses Table */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-zinc-500">Loading...</div>
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-zinc-900">Code</th>
                <th className="px-4 py-3 text-left font-semibold text-zinc-900">Name</th>
                <th className="px-4 py-3 text-center font-semibold text-zinc-900">Credits</th>
                <th className="px-4 py-3 text-center font-semibold text-zinc-900">Students</th>
                <th className="px-4 py-3 text-center font-semibold text-zinc-900">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-zinc-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {paginatedCourses.length > 0 ? (
                paginatedCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-zinc-50 transition">
                    <td className="px-4 py-3 font-medium text-zinc-900">{course.subject_code}</td>
                    <td className="px-4 py-3 text-zinc-700">{course.subject_name}</td>
                    <td className="px-4 py-3 text-center text-zinc-700">{course.credits ?? 3}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Users className="h-4 w-4 text-zinc-400" />
                        <span className="font-medium">{course.active_students_count ?? 0}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block rounded-full px-2 py-1 text-xs font-medium cursor-pointer transition ${
                          course.status === 'OPEN'
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}
                        onClick={() => toggleStatus(course)}
                      >
                        {course.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button className="text-xs font-medium text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition">
                        Assign
                      </button>
                      <button
                        onClick={() => handleDelete(course.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-red-100 transition text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                    No courses found
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-4 py-3">
              <p className="text-xs text-zinc-600">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, filteredCourses.length)} of{' '}
                {filteredCourses.length} courses
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="rounded border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-100 disabled:opacity-50 transition"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-xs text-zinc-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="rounded border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-100 disabled:opacity-50 transition"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
