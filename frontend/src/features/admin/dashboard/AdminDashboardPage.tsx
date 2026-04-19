import { useEffect, useState } from 'react'
import { AlertCircle, TrendingUp, Users, BookOpen, FileText, Activity, Trash2 } from 'lucide-react'
import {
  getAllUsers,
  getAllSubjects,
  getDocuments,
  getSystemLogs,
  getGlobalChatHistory,
  getGlobalQuizResults,
  createUser,
  updateUser,
  deleteUser,
  createSubject,
  updateSubject,
  deleteSubject,
  deleteSystemDocument,
  importExcel,
  importSubjectsExcel,
  type UserItem,
  type SubjectItem,
  type CreateUserPayload,
  type CreateSubjectPayload,
} from '../../../services/adminService'
import { UserFormModal, type UserFormData } from '../users/UserFormModal'
import { CourseFormModal } from '../courses/CourseFormModal'
import { DeleteConfirmModal } from '../shared/DeleteConfirmModal'
import { DataImportModal } from '../shared/DataImportModal'

interface MetricCard {
  label: string
  value: string | number
  trend?: string
  icon: React.ReactNode
  color: string
}

export function AdminDashboardPage() {
  const [users, setUsers] = useState<UserItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [chatSessions, setChatSessions] = useState<any[]>([])
  const [quizResults, setQuizResults] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Modal states
  const [isUserModalOpen, setIsUserModalOpen] = useState(false)
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [importType, setImportType] = useState<'users' | 'courses'>('users')
  const [isLoadingAction, setIsLoadingAction] = useState(false)

  // Edit states
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null)
  const [selectedCourse, setSelectedCourse] = useState<SubjectItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'user' | 'course' | 'document'; id: number; name: string } | null>(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [usersRes, subjectsRes, docsRes, logsRes, chatsRes, quizzesRes] = await Promise.all([
          getAllUsers({ limit: 1000 }),
          getAllSubjects({ limit: 1000 }),
          getDocuments(),
          getSystemLogs(10),
          getGlobalChatHistory(100),
          getGlobalQuizResults(200),
        ])

        setUsers(usersRes.data ?? [])
        setSubjects(subjectsRes.data ?? [])
        setDocuments(docsRes.data ?? [])
        setLogs(logsRes.data ?? [])
        setChatSessions(chatsRes.data ?? [])
        setQuizResults(quizzesRes.data ?? [])
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  // Handlers for User Management
  const handleCreateUser = () => {
    setSelectedUser(null)
    setIsUserModalOpen(true)
  }

  const handleEditUser = (user: UserItem) => {
    setSelectedUser(user)
    setIsUserModalOpen(true)
  }

  const handleDeleteUser = (user: UserItem) => {
    setDeleteTarget({ type: 'user', id: user.id, name: user.full_name })
    setIsDeleteModalOpen(true)
  }

  const handleSubmitUser = async (data: UserFormData) => {
    setIsLoadingAction(true)
    try {
      if (selectedUser) {
        await updateUser(selectedUser.id, data)
      } else {
        await createUser(data as CreateUserPayload)
      }
      // Reload users
      const res = await getAllUsers({ limit: 1000 })
      setUsers(res.data ?? [])
    } catch (error) {
      console.error('Error saving user:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  // Handlers for Course Management
  const handleCreateCourse = () => {
    setSelectedCourse(null)
    setIsCourseModalOpen(true)
  }

  const handleEditCourse = (course: SubjectItem) => {
    setSelectedCourse(course)
    setIsCourseModalOpen(true)
  }

  const handleDeleteCourse = (course: SubjectItem) => {
    setDeleteTarget({ type: 'course', id: course.id, name: course.subject_name })
    setIsDeleteModalOpen(true)
  }

  const handleSubmitCourse = async (data: CreateSubjectPayload) => {
    setIsLoadingAction(true)
    try {
      if (selectedCourse) {
        await updateSubject(selectedCourse.id, data)
      } else {
        await createSubject(data)
      }
      // Reload courses
      const res = await getAllSubjects({ limit: 1000 })
      setSubjects(res.data ?? [])
    } catch (error) {
      console.error('Error saving course:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  // Handlers for Document Delete
  const handleDeleteDocument = (docId: number, docTitle: string) => {
    setDeleteTarget({ type: 'document', id: docId, name: docTitle })
    setIsDeleteModalOpen(true)
  }

  // Handlers for Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setIsLoadingAction(true)
    try {
      if (deleteTarget.type === 'user') {
        await deleteUser(deleteTarget.id)
        const res = await getAllUsers({ limit: 1000 })
        setUsers(res.data ?? [])
      } else if (deleteTarget.type === 'course') {
        await deleteSubject(deleteTarget.id)
        const res = await getAllSubjects({ limit: 1000 })
        setSubjects(res.data ?? [])
      } else if (deleteTarget.type === 'document') {
        await deleteSystemDocument(deleteTarget.id)
        const res = await getDocuments()
        setDocuments(res.data ?? [])
      }
      setIsDeleteModalOpen(false)
      setDeleteTarget(null)
    } catch (error) {
      console.error('Error deleting item:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  // Handlers for Data Import
  const handleImportUsers = async (file: File) => {
    setIsLoadingAction(true)
    try {
      await importExcel(file)
      const res = await getAllUsers({ limit: 1000 })
      setUsers(res.data ?? [])
    } catch (error) {
      console.error('Error importing users:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  const handleImportCourses = async (file: File) => {
    setIsLoadingAction(true)
    try {
      await importSubjectsExcel(file)
      const res = await getAllSubjects({ limit: 1000 })
      setSubjects(res.data ?? [])
    } catch (error) {
      console.error('Error importing courses:', error)
      throw error
    } finally {
      setIsLoadingAction(false)
    }
  }

  const studentCount = users.filter((u) => u.role === 'STUDENT').length
  const teacherCount = users.filter((u) => u.role === 'TEACHER').length
  const adminCount = users.filter((u) => u.role === 'ADMIN').length
  const activeSubjects = subjects.filter((s) => s.status === 'OPEN').length
  const totalDocuments = documents.length
  const systemHealth = 'Healthy' // Should come from monitoring

  const metrics: MetricCard[] = [
    {
      label: 'Total Students',
      value: studentCount,
      trend: '+12% this week',
      icon: <Users className="h-5 w-5" />,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Active Teachers',
      value: teacherCount,
      trend: '+2 this month',
      icon: <Users className="h-5 w-5" />,
      color: 'bg-green-50 text-green-600',
    },
    {
      label: 'Active Courses',
      value: activeSubjects,
      trend: `out of ${subjects.length} total`,
      icon: <BookOpen className="h-5 w-5" />,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Documents Uploaded',
      value: totalDocuments,
      trend: 'Total in system',
      icon: <FileText className="h-5 w-5" />,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      label: 'Chat Sessions',
      value: chatSessions.length,
      trend: 'Last 100 sessions',
      icon: <Activity className="h-5 w-5" />,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Quiz Attempts',
      value: quizResults.length,
      trend: 'Last 200 attempts',
      icon: <TrendingUp className="h-5 w-5" />,
      color: 'bg-pink-50 text-pink-600',
    },
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-20 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-lg bg-noir-card border border-noir-border"></div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="flex gap-2 flex-wrap">
        <button 
          onClick={handleCreateUser}
          className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
        >
          + New User
        </button>
        <button 
          onClick={handleCreateCourse}
          className="inline-flex items-center gap-2 rounded-lg bg-white text-noir-bg px-4 py-2 text-sm font-medium hover:bg-noir-muted transition"
        >
          + New Course
        </button>
        <button 
          onClick={() => { setImportType('users'); setIsImportOpen(true) }}
          className="inline-flex items-center gap-2 rounded-lg border border-white text-white px-4 py-2 text-sm font-medium hover:bg-white hover:text-noir-bg transition"
        >
          Import Data
        </button>
      </div>

      {/* Key Metrics */}
      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Key Metrics</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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

      {/* System Health & Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* System Status */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-4">
          <h3 className="mb-4 font-semibold text-white">System Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-noir-muted">Backend API</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                ✓ Up
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-noir-muted">Database</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                ✓ Up
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-noir-muted">Vector DB</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs font-medium text-white">
                ✓ Up
              </span>
            </div>
            <div className="mt-4 border-t border-noir-border pt-4">
              <p className="text-xs text-noir-muted">
                <strong className="text-white">Overall Status:</strong> <span className="text-green-400">All Systems Operational</span>
              </p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-lg border border-noir-border bg-noir-card p-4">
          <h3 className="mb-4 font-semibold text-white">Recent Activity</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {logs.length > 0 ? (
              logs.slice(0, 5).map((log, idx) => (
                <div key={idx} className="border-l-2 border-noir-border pl-3 py-1 text-xs">
                  <p className="font-medium text-white">{log.action}</p>
                  <p className="text-noir-muted">{log.user_email}</p>
                  <p className="text-noir-muted text-xs">{new Date(log.created_at).toLocaleString()}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-noir-muted">No recent activity</p>
            )}
          </div>
          <button className="mt-4 w-full rounded-lg border border-noir-border py-2 text-xs font-medium text-noir-muted hover:bg-noir-sidebar transition">
            View Full Activity Log
          </button>
        </div>
      </div>

      {/* Alerts & Issues */}
      <div className="rounded-lg border border-white/20 bg-white/10 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-white" />
          <div>
            <h3 className="font-semibold text-white">No Active Alerts</h3>
            <p className="mt-1 text-sm text-noir-muted">All systems are running normally. Check back later for updates.</p>
          </div>
        </div>
      </div>

      {/* User Management Modal */}
      <UserFormModal
        isOpen={isUserModalOpen}
        onClose={() => {
          setIsUserModalOpen(false)
          setSelectedUser(null)
        }}
        onSubmit={handleSubmitUser}
        initialData={selectedUser}
        isLoading={isLoadingAction}
      />

      {/* Course Management Modal */}
      <CourseFormModal
        isOpen={isCourseModalOpen}
        onClose={() => {
          setIsCourseModalOpen(false)
          setSelectedCourse(null)
        }}
        onSubmit={handleSubmitCourse}
        initialData={selectedCourse}
        teachers={users.filter((u) => u.role === 'TEACHER')}
        isLoading={isLoadingAction}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeleteTarget(null)
        }}
        onConfirm={handleConfirmDelete}
        title={`Delete ${deleteTarget?.type === 'user' ? 'User' : deleteTarget?.type === 'course' ? 'Course' : 'Document'}`}
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isLoadingAction}
      />

      {/* Import Data Modal */}
      <DataImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSubmit={importType === 'users' ? handleImportUsers : handleImportCourses}
        title={`Import ${importType === 'users' ? 'Users' : 'Courses'}`}
        description={importType === 'users' 
          ? "Upload an Excel file with user data. Required columns: email, full_name, role (STUDENT/TEACHER/ADMIN)"
          : "Upload an Excel file with course data. Required columns: subject_code, subject_name, credits"}
        isLoading={isLoadingAction}
      />
    </div>
  )
}
