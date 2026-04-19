import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { AdminLayout, type DashboardTab } from '../features/admin/components'
import { AdminDashboardPage, CreateImportDataPage, UsersList, CoursesList as AdminCoursesList, DocumentsList as AdminDocumentsList, AIConfigPage, MonitoringPage, AdminCoursesPage, AdminDocumentsPage, AdminQuizzesPage } from '../features/admin'
import { ChatHistory, QuizResults, StudentDashboardPage } from '../features/student'
import { TeacherDashboardPage, CoursesList as TeacherCoursesList, StudentsList as TeacherStudentsList } from '../features/teacher'
import { TeacherDocumentsPage } from '../features/teacher/documents/TeacherDocumentsPage'
import { TeacherQuizzesPage } from '../features/teacher/quizzes/TeacherQuizzesPage'
import { useAuth } from '../shared/hooks'
import { clearAuthSession } from '../shared/lib/auth'

function renderAdminTab(tab: DashboardTab) {
  switch (tab) {
    case 'admin-dashboard':
      return <AdminDashboardPage />
    case 'admin-data-management':
      return <CreateImportDataPage />
    case 'admin-users':
      return <UsersList />
    case 'admin-courses':
      return <AdminCoursesPage />
    case 'admin-documents':
      return <AdminDocumentsPage />
    case 'admin-quizzes':
      return <AdminQuizzesPage />
    case 'admin-ai-config':
      return <AIConfigPage />
    case 'admin-settings':
      return <div className="space-y-4"><h2 className="text-lg font-semibold text-white">System Settings</h2><p className="text-noir-muted">Coming Soon - General configuration, email, notifications, and feature flags</p></div>
    case 'admin-monitoring':
      return <MonitoringPage />
    default:
      return <AdminDashboardPage />
  }
}

function renderTeacherTab(tab: DashboardTab) {
  switch (tab) {
    case 'teacher-dashboard':
      return <TeacherDashboardPage />
    case 'teacher-subjects':
      return <TeacherCoursesList />
    case 'teacher-docs':
      return <TeacherDocumentsPage />
    case 'teacher-quiz':
      return <TeacherQuizzesPage />
    case 'teacher-students':
      return <TeacherStudentsList />
    default:
      return <TeacherDashboardPage />
  }
}

function renderStudentTab(tab: DashboardTab) {
  switch (tab) {
    case 'student-dashboard':
      return <StudentDashboardPage />
    case 'student-chat':
      return <StudentDashboardPage /> // Redirected to /chat in handler
    case 'student-history':
      return <ChatHistory />
    case 'student-quiz-results':
      return <QuizResults />
    default:
      return <StudentDashboardPage />
  }
}

function resolveDefaultTab(role: 'ADMIN' | 'TEACHER' | 'STUDENT'): DashboardTab {
  switch (role) {
    case 'ADMIN':
      return 'admin-dashboard'
    case 'TEACHER':
      return 'teacher-dashboard'
    case 'STUDENT':
      return 'student-dashboard'
  }
}

function getPageTitle(role: 'ADMIN' | 'TEACHER' | 'STUDENT', tab: DashboardTab): string {
  const titleMap: Record<DashboardTab, string> = {
    'admin-dashboard': 'Dashboard',
    'admin-data-management': 'Create & Import Data',
    'admin-users': 'Users & Access',
    'admin-courses': 'Courses & Enrollment',
    'admin-documents': 'Documents & RAG',
    'admin-quizzes': 'Quiz Management',
    'admin-ai-config': 'AI Model Configuration',
    'admin-settings': 'System Settings',
    'admin-monitoring': 'System Monitoring',
    'teacher-dashboard': 'Dashboard',
    'teacher-subjects': 'My Courses',
    'teacher-docs': 'Documents (RAG)',
    'teacher-quiz': 'Quiz Management',
    'teacher-students': 'Student Tracking',
    'student-dashboard': 'Dashboard',
    'student-chat': 'Chatbot',
    'student-history': 'Chat History',
    'student-quiz-results': 'Quiz Results',
  }
  return titleMap[tab] ?? 'Dashboard'
}

function PageHeader({ role, activeTab }: { role: 'ADMIN' | 'TEACHER' | 'STUDENT'; activeTab: DashboardTab }) {
  const title = getPageTitle(role, activeTab)
  const subtitle = role === 'ADMIN' ? 'System Administration' : role === 'TEACHER' ? 'Course Management' : 'Learning Portal'

  return (
    <header className="rounded-lg border border-noir-border bg-noir-card px-6 py-4 transition-all duration-300" key={`header-${activeTab}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-noir-muted">{subtitle}</p>
      <h1 className="mt-1 text-2xl font-bold text-white">{title}</h1>
    </header>
  )
}

export function DashboardPage() {
  const { role, isAuthenticated, displayName, email } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" replace />
  }

  // Initialize activeTab from localStorage if available, otherwise use default
  const [activeTab, setActiveTab] = useState<DashboardTab>(() => {
    const saved = localStorage.getItem(`dashboard-tab-${role}`)
    return (saved as DashboardTab) || resolveDefaultTab(role)
  })

  // Update localStorage whenever activeTab changes
  useEffect(() => {
    if (role) {
      localStorage.setItem(`dashboard-tab-${role}`, activeTab)
    }
  }, [activeTab, role])

  const handleLogout = () => {
    clearAuthSession()
    navigate('/login', { replace: true })
  }

  const handleChangeTab = (tab: DashboardTab) => {
    // Special handling for student chat - navigate to /chat instead
    if (role === 'STUDENT' && tab === 'student-chat') {
      navigate('/chat')
      return
    }
    setActiveTab(tab)
  }

  const content = useMemo(() => {
    switch (role) {
      case 'ADMIN':
        return renderAdminTab(activeTab)
      case 'TEACHER':
        return renderTeacherTab(activeTab)
      case 'STUDENT':
        return renderStudentTab(activeTab)
    }
  }, [role, activeTab])

  return (
    <div className="min-h-screen bg-noir-bg" style={{ fontFamily: '"Inter", "Space Grotesk", "Segoe UI", sans-serif' }}>
      <AdminLayout
        role={role}
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        displayName={displayName}
        email={email}
        onLogout={handleLogout}
      />

      <main className="ml-[280px] min-h-screen px-6 py-6">
        <div className="mx-auto max-w-6xl space-y-6">
          <PageHeader role={role} activeTab={activeTab} />
          <div className="rounded-lg bg-noir-card border border-noir-border p-6 transition-all duration-300" key={activeTab}>
            {content}
          </div>
        </div>
      </main>
    </div>
  )
}
