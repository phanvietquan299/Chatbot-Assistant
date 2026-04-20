import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { getMySubjects, type TeacherSubjectItem } from '../../../services/teacherService'
import { StudentsList } from './StudentsList'

export function CoursePage() {
  const { subjectId } = useParams<{ subjectId: string }>()
  const navigate = useNavigate()
  const [subject, setSubject] = useState<TeacherSubjectItem | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadSubject() {
      setLoading(true)
      try {
        const result = await getMySubjects()
        const found = result.data?.find(s => s.id === Number(subjectId))
        if (found) {
          setSubject(found)
        } else {
          navigate('/teacher/courses')
        }
      } catch (err) {
        console.error('Failed to load subject', err)
        navigate('/teacher/courses')
      } finally {
        setLoading(false)
      }
    }

    if (subjectId) {
      void loadSubject()
    }
  }, [subjectId, navigate])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="h-8 w-8 rounded-full border-4 border-zinc-200 border-t-blue-600 animate-spin mx-auto mb-2"></div>
          <p className="text-sm text-zinc-600">Loading course...</p>
        </div>
      </div>
    )
  }

  if (!subject) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-700">Course not found</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Back Button */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/teacher/courses')}
          className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 transition"
          title="Back to Courses"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-zinc-900">{subject.subject_name}</h1>
          </div>
          <p className="text-xs text-zinc-600 mt-1">{subject.subject_code}</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-600">Active Students</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{subject.active_students_count ?? 0}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-600">Credits</p>
          <p className="text-2xl font-bold text-zinc-900 mt-1">{subject.credits ?? '-'}</p>
        </div>
      </div>

      {/* Students List */}
      <div>
        <StudentsList subjectId={Number(subjectId)} />
      </div>
    </div>
  )
}
