import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, AlertCircle } from 'lucide-react'
import { getMySubjects, type TeacherSubjectItem } from '../../../services/teacherService'

export function CoursesList() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<TeacherSubjectItem[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getMySubjects()
        setRows(result.data ?? [])
        if (result.error) setMessage(result.error)
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [])

  const handleViewCourse = (subjectId: number) => {
    navigate(`/teacher/courses/${subjectId}`)
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-blue-600" />
        <h2 className="text-xl font-semibold text-zinc-900">My Courses</h2>
        <span className="text-xs text-zinc-500">({rows.length} courses)</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="h-8 w-8 rounded-full border-4 border-zinc-200 border-t-blue-600 animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-zinc-600">Loading courses...</p>
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-6 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-zinc-300" />
          <p className="mt-3 text-sm text-zinc-600">No courses assigned yet</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((item) => (
            <button
              key={item.id}
              onClick={() => handleViewCourse(item.id)}
              className="rounded-lg border border-zinc-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-zinc-900">{item.subject_name}</h3>
                  <p className="text-xs text-zinc-600 mt-1">{item.subject_code}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600">{item.active_students_count ?? 0}</p>
                  <p className="text-xs text-zinc-600">students</p>
                </div>
              </div>
              <p className="text-xs text-zinc-500 mt-4">Click to view details →</p>
            </button>
          ))}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 flex gap-3">
          <AlertCircle className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-yellow-700">{message}</p>
        </div>
      )}
    </section>
  )
}
