import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react'
import { AdminLayout, type DashboardTab } from '../features/admin/components'
import { AdminDashboardPage, CreateImportDataPage, UsersList, AIConfigPage, MonitoringPage, AdminCoursesPage, AdminDocumentsPage, AdminQuizzesPage } from '../features/admin'
import { ChatHistory, StudentDashboardPage } from '../features/student'
import { TeacherDashboardPage, CoursesList as TeacherCoursesList, StudentsList as TeacherStudentsList } from '../features/teacher'
import { TeacherDocumentsPage } from '../features/teacher/documents/TeacherDocumentsPage'
import { TeacherQuizzesPage } from '../features/teacher/quizzes/TeacherQuizzesPage'
import { useAuth } from '../shared/hooks'
import { clearAuthSession } from '../shared/lib/auth'
import './dashboard-shell.css'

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
    case 'student-courses':
    case 'student-quizzes':
      return <StudentDashboardPage />
    case 'student-history':
      return <ChatHistory />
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
    'student-chat': 'Chat',
    'student-courses': 'My courses',
    'student-quizzes': 'Quizzes',
    'student-history': 'Chat History',
  }
  return titleMap[tab] ?? 'Dashboard'
}

function PageHeader({
  role,
  activeTab,
  theme,
  onToggleTheme,
  onToggleSidebar,
  isSidebarOpen,
}: {
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  activeTab: DashboardTab
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onToggleSidebar: () => void
  isSidebarOpen: boolean
}) {
  const title = getPageTitle(role, activeTab)

  return (
    <header className="dashboard-page-header">
      <button type="button" className="dashboard-icon-button dashboard-sidebar-toggle" onClick={onToggleSidebar} aria-label={isSidebarOpen ? 'Thu gọn thanh điều hướng' : 'Mở thanh điều hướng'}>
        {isSidebarOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
      </button>
      <h1>{title}</h1>
      <button
        type="button"
        className="dashboard-icon-button dashboard-theme-toggle"
        onClick={onToggleTheme}
        aria-label={`Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
        title={`Chuyển sang giao diện ${theme === 'light' ? 'tối' : 'sáng'}`}
      >
        {theme === 'light' ? <Moon /> : <Sun />}
      </button>
    </header>
  )
}

type DashboardTheme = 'light' | 'dark'
const CHAT_THEME_STORAGE_KEY = 'course-assistant.chat-theme'

function getInitialTheme(): DashboardTheme {
  const savedTheme = window.localStorage.getItem(CHAT_THEME_STORAGE_KEY)
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function DashboardPage() {
  const { role, isAuthenticated, displayName, email } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Initialize activeTab from localStorage if available, otherwise use default
  const [activeTab, setActiveTab] = useState<DashboardTab>(() => {
    const saved = role ? localStorage.getItem(`dashboard-tab-${role}`) : null
    return (saved as DashboardTab) || (role ? resolveDefaultTab(role) : 'student-dashboard')
  })
  const [theme, setTheme] = useState<DashboardTheme>(getInitialTheme)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  // Update localStorage whenever activeTab changes
  useEffect(() => {
    if (role) {
      localStorage.setItem(`dashboard-tab-${role}`, activeTab)
    }
  }, [activeTab, role])

  useEffect(() => {
    window.localStorage.setItem(CHAT_THEME_STORAGE_KEY, theme)
    document.documentElement.style.colorScheme = theme
  }, [theme])

  useEffect(() => {
    const sectionId = activeTab === 'student-courses' ? 'courses' : activeTab === 'student-quizzes' ? 'quizzes' : null
    if (role !== 'STUDENT' || !sectionId) {
      return
    }

    window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [activeTab, location.hash, role])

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

    if (role === 'STUDENT' && (tab === 'student-courses' || tab === 'student-quizzes')) {
      const sectionId = tab === 'student-courses' ? 'courses' : 'quizzes'
      setActiveTab(tab)
      navigate(`/student#${sectionId}`)
      return
    }

    setActiveTab(tab)
  }

  const content = useMemo(() => {
    if (!role) {
      return null
    }

    switch (role) {
      case 'ADMIN':
        return renderAdminTab(activeTab)
      case 'TEACHER':
        return renderTeacherTab(activeTab)
      case 'STUDENT':
        return renderStudentTab(activeTab)
    }
  }, [role, activeTab])

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className={['dashboard-app-shell', isSidebarOpen ? '' : 'sidebar-collapsed'].join(' ')} data-theme={theme}>
      <AdminLayout
        role={role}
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        displayName={displayName}
        email={email}
        onLogout={handleLogout}
        isOpen={isSidebarOpen}
      />
      {isSidebarOpen ? (
        <button
          type="button"
          className="dashboard-sidebar-backdrop"
          aria-label="Đóng thanh điều hướng"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <main className="dashboard-main">
        <PageHeader
          role={role}
          activeTab={activeTab}
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
          onToggleSidebar={() => setIsSidebarOpen((current) => !current)}
          isSidebarOpen={isSidebarOpen}
        />
        <div className={['dashboard-content', role === 'STUDENT' ? 'is-student' : ''].join(' ')}>
          <div className="dashboard-role-content" key={activeTab}>
            {content}
          </div>
        </div>
      </main>
    </div>
  )
}
