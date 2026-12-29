import {
  Activity,
  BookOpen,
  Bot,
  Database,
  FileText,
  History,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  Upload,
  Users,
  Zap,
  type LucideIcon,
  ChevronDown,
} from 'lucide-react'
import { useState } from 'react'

type Role = 'ADMIN' | 'TEACHER' | 'STUDENT'

export type DashboardTab =
  | 'admin-dashboard'
  | 'admin-data-management'
  | 'admin-users'
  | 'admin-courses'
  | 'admin-documents'
  | 'admin-quizzes'
  | 'admin-ai-config'
  | 'admin-settings'
  | 'admin-monitoring'
  | 'teacher-dashboard'
  | 'teacher-subjects'
  | 'teacher-docs'
  | 'teacher-quiz'
  | 'teacher-students'
  | 'student-dashboard'
  | 'student-chat'
  | 'student-courses'
  | 'student-quizzes'
  | 'student-history'

export interface SidebarItem {
  key: DashboardTab
  label: string
  icon: LucideIcon
}

export interface SidebarSection {
  label: string
  items: SidebarItem[]
}

const ADMIN_SECTIONS: SidebarSection[] = [
  {
    label: 'DASHBOARD',
    items: [{ key: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'DATA MANAGEMENT',
    items: [
      { key: 'admin-data-management', label: 'Create & Import', icon: Upload },
    ],
  },
  {
    label: 'SYSTEM MANAGEMENT',
    items: [
      { key: 'admin-users', label: 'Users & Access', icon: Users },
      { key: 'admin-courses', label: 'Courses & Enrollment', icon: BookOpen },
      { key: 'admin-documents', label: 'Documents & RAG', icon: FileText },
      { key: 'admin-quizzes', label: 'Quizzes', icon: FileText },
    ],
  },
  {
    label: 'SYSTEM CONFIGURATION',
    items: [
      { key: 'admin-ai-config', label: 'AI Model Config', icon: Zap },
      { key: 'admin-settings', label: 'System Settings', icon: Settings },
    ],
  },
  {
    label: 'MONITORING',
    items: [
      { key: 'admin-monitoring', label: 'System Monitoring', icon: Activity },
    ],
  },
]

const TEACHER_SECTIONS: SidebarSection[] = [
  {
    label: 'DASHBOARD',
    items: [{ key: 'teacher-dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'COURSES & CONTENT',
    items: [
      { key: 'teacher-subjects', label: 'My Courses', icon: BookOpen },
      { key: 'teacher-docs', label: 'Documents (RAG)', icon: Database },
      { key: 'teacher-quiz', label: 'Quiz Management', icon: FileText },
    ],
  },
  {
    label: 'STUDENTS',
    items: [{ key: 'teacher-students', label: 'Student Tracking', icon: Users }],
  },
]

const STUDENT_SECTIONS: SidebarSection[] = [
  {
    label: 'Workspace',
    items: [
      { key: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { key: 'student-chat', label: 'Chat', icon: Bot },
      { key: 'student-quizzes', label: 'Quizzes', icon: Zap },
      { key: 'student-courses', label: 'My courses', icon: BookOpen },
    ],
  },
  {
    label: 'History',
    items: [
      { key: 'student-history', label: 'Chat History', icon: History },
    ],
  },
]

function getRoleSections(role: Role): SidebarSection[] {
  switch (role) {
    case 'ADMIN':
      return ADMIN_SECTIONS
    case 'TEACHER':
      return TEACHER_SECTIONS
    case 'STUDENT':
      return STUDENT_SECTIONS
  }
}

interface ImprovedSidebarProps {
  role: Role
  activeTab: DashboardTab
  onChangeTab: (tab: DashboardTab) => void
  displayName?: string
  email?: string
  onLogout?: () => void
  isOpen: boolean
}

export function AdminLayout({
  role,
  activeTab,
  onChangeTab,
  displayName,
  email,
  onLogout,
  isOpen,
}: ImprovedSidebarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const sections = getRoleSections(role)

  return (
    <aside className={['dashboard-sidebar fixed inset-y-0 left-0 z-30 w-[280px] border-r border-noir-border bg-noir-sidebar text-white', isOpen ? 'is-open' : 'is-closed'].join(' ')}>
      <div className="dashboard-sidebar-inner flex h-full flex-col px-4 py-6">
        <div className="dashboard-brand">
          <span className="dashboard-brand-mark"><GraduationCap /></span>
          <span>Course Assistant</span>
        </div>

        <nav className="dashboard-navigation mt-6 flex-1 space-y-6">
          {sections.map((section) => (
            <div key={section.label}>
              <h3 className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-noir-muted">
                {section.label}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const isActive = item.key === activeTab
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChangeTab(item.key)}
                      className={[
                        'dashboard-navigation-item w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-all duration-200',
                        isActive
                          ? 'bg-noir-card text-white font-medium border border-noir-border'
                          : 'text-noir-muted hover:bg-noir-card/50 hover:text-white',
                      ].join(' ')}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.5} />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="dashboard-user-area border-t border-noir-border pt-4 space-y-3">
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="dashboard-user-trigger w-full rounded-lg bg-noir-card border border-noir-border px-3 py-3 text-left hover:border-noir-muted transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{displayName || role}</p>
                  {email ? <p className="mt-1 text-xs text-noir-muted">{email}</p> : null}
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-noir-muted transition-transform ${
                    showUserMenu ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && onLogout && (
              <div className="dashboard-user-menu absolute bottom-full left-3 right-3 z-50 mb-2 rounded-lg border border-noir-border bg-noir-card shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    onLogout()
                    setShowUserMenu(false)
                  }}
                  className="dashboard-logout w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-all text-red-500 hover:bg-noir-sidebar hover:text-red-400 rounded-lg"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
