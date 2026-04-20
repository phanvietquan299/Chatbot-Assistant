import { useEffect, useState } from 'react'
import { AlertCircle, TrendingUp, Users, BookOpen, FileText, BarChart3 } from 'lucide-react'
import { getMySubjects, getStudentTracking, getRagDocuments, getTeacherQuizzes } from '../../../services/teacherService'
import type { TeacherSubjectItem } from '../../../services/teacherService'

interface MetricCard {
  label: string
  value: string | number
  trend?: string
  icon: React.ReactNode
  color: string
}

export function TeacherDashboardPage() {
  const [subjects, setSubjects] = useState<TeacherSubjectItem[]>([])
  const [studentTracking, setStudentTracking] = useState<any[]>([])
  const [totalStudents, setTotalStudents] = useState(0)
  const [totalDocuments, setTotalDocuments] = useState(0)
  const [totalQuizzes, setTotalQuizzes] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [subjectsRes, docsRes, quizzesRes, trackingRes] = await Promise.all([
          getMySubjects(),
          getRagDocuments(),
          getTeacherQuizzes(),
          getStudentTracking(),
        ])

        const subs = subjectsRes.data ?? []
        setSubjects(subs)
        setTotalDocuments((docsRes.data ?? []).length)
        setTotalQuizzes((quizzesRes.data ?? []).length)
        setStudentTracking((trackingRes.data ?? []).slice(0, 5))

        // Calculate total students across all courses
        let totalStudents = 0
        for (const subject of subs) {
          totalStudents += subject.active_students_count ?? 0
        }
        setTotalStudents(totalStudents)
      } catch (error) {
        console.error('Error loading teacher dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
          ))}
        </div>
      </div>
    )
  }

  const metrics: MetricCard[] = [
    {
      label: 'My Courses',
      value: subjects.length,
      trend: 'Active courses',
      icon: <BookOpen className="h-5 w-5" />,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Students',
      value: totalStudents,
      trend: 'Across all courses',
      icon: <Users className="h-5 w-5" />,
      color: 'bg-green-50 text-green-600',
    },
    {
      label: 'Documents Uploaded',
      value: totalDocuments,
      trend: 'Learning materials',
      icon: <FileText className="h-5 w-5" />,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Quizzes Created',
      value: totalQuizzes,
      trend: 'Assessments',
      icon: <BarChart3 className="h-5 w-5" />,
      color: 'bg-orange-50 text-orange-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="flex gap-2 flex-wrap">
        <button className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition">
          + Create Quiz
        </button>
        <button className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition">
          + Upload Documents
        </button>
      </div>

      {/* Key Metrics */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Teaching Overview</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className="rounded-lg border border-noir-border bg-noir-card p-4 hover:border-white/20 transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-noir-muted">{metric.label}</p>
                  <p className="mt-1 text-2xl font-bold text-white">{metric.value}</p>
                  <p className="mt-1 text-xs text-noir-muted">{metric.trend}</p>
                </div>
                <div className="rounded-lg p-2 bg-white/10 text-white">{metric.icon}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* My Courses & Student Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* My Courses Section */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-4">
          <h3 className="mb-4 font-semibold text-white">My Courses</h3>
          <div className="space-y-3">
            {subjects.length > 0 ? (
              subjects.slice(0, 5).map((subject) => (
                <div
                  key={subject.id}
                  className="flex items-center justify-between rounded-lg border border-noir-border p-3 hover:bg-noir-sidebar transition"
                >
                  <div>
                    <p className="font-medium text-white">{subject.subject_name}</p>
                    <p className="text-xs text-noir-muted">{subject.subject_code}</p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                    {subject.active_students_count ?? 0} students
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-noir-muted">No courses assigned yet</p>
            )}
          </div>
          {subjects.length > 5 && (
            <button className="mt-4 w-full rounded-lg border border-noir-border py-2 text-xs font-medium text-noir-muted hover:bg-noir-sidebar transition">
              View All Courses ({subjects.length})
            </button>
          )}
        </div>

        {/* Student Activity Section */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-4">
          <h3 className="mb-4 font-semibold text-white">Student Activity</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {studentTracking.length > 0 ? (
              studentTracking.map((activity, idx) => (
                <div key={idx} className="border-l-2 border-noir-border pl-3 py-1">
                  <p className="text-xs font-medium text-white">{activity.student_name || 'Student'}</p>
                  <p className="text-xs text-noir-muted">{activity.course_name || 'Course'}</p>
                  <p className="text-xs text-noir-muted">
                    {activity.last_activity ? new Date(activity.last_activity).toLocaleDateString() : 'No activity'}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-noir-muted">No recent student activity</p>
            )}
          </div>
          <button className="mt-4 w-full rounded-lg border border-noir-border py-2 text-xs font-medium text-noir-muted hover:bg-noir-sidebar transition">
            View All Activity
          </button>
        </div>
      </div>

      {/* Teaching Status & Notifications */}
      <div className="rounded-lg border border-noir-border bg-noir-card p-4">
        <h3 className="mb-4 font-semibold text-white">Teaching Status</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-noir-muted">Courses Assigned</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
              ✓ {subjects.length} active
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-noir-muted">Documents Available</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
              ✓ {totalDocuments} uploaded
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-noir-muted">Assessments Created</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
              ✓ {totalQuizzes} quizzes
            </span>
          </div>
          <div className="mt-4 border-t border-noir-border pt-4">
            <p className="text-xs text-noir-muted">
              <strong className="text-white">Overall Status:</strong>{' '}
              <span className="text-green-400">All systems operational</span>
            </p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="rounded-lg border border-white/20 bg-white/10 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-white" />
          <div>
            <h3 className="font-semibold text-white">Teaching Tips</h3>
            <p className="mt-1 text-sm text-noir-muted">
              Keep your course materials updated and regularly check student progress to ensure effective learning outcomes.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
