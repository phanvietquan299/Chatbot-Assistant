import {
  Activity,
  AlertCircle,
  BookOpen,
  Bot,
  Database,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Settings,
  Shield,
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
  | 'student-history'
  | 'student-quiz-results'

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
    label: 'LEARNING',
    items: [
      { key: 'student-dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { key: 'student-chat', label: 'Chatbot', icon: Bot },
    ],
  },
  {
    label: 'HISTORY & RESULTS',
    items: [
      { key: 'student-history', label: 'Chat History', icon: History },
      { key: 'student-quiz-results', label: 'Quiz Results', icon: FileText },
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
}

export function AdminLayout({
  role,
  activeTab,
  onChangeTab,
  displayName,
  email,
  onLogout,
}: ImprovedSidebarProps) {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const sections = getRoleSections(role)

  return (
    <aside className="fixed inset-y-0 left-0 z-30 w-[280px] border-r border-noir-border bg-noir-sidebar text-white">
      <div className="flex h-full flex-col px-4 py-6">
        {/* Header */}
        <div className="border-b border-noir-border pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-noir-muted">
            {role === 'ADMIN' ? 'Admin Panel' : role === 'TEACHER' ? 'Teacher Portal' : 'Student Portal'}
          </p>
          <h1 className="mt-2 text-xl font-bold text-white">Control Hub</h1>
        </div>

        {/* Navigation Sections */}
        <nav className="mt-6 flex-1 space-y-6">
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
                        'w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-all duration-200',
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

        {/* User Info Card & Logout */}
        <div className="border-t border-noir-border pt-4 space-y-3">
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-full rounded-lg bg-noir-card border border-noir-border px-3 py-3 text-left hover:border-noir-muted transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{displayName || role}</p>
                  <p className="mt-1 text-xs text-noir-muted">{email || 'No email'}</p>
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
              <div className="absolute bottom-full left-3 right-3 mb-2 rounded-lg border border-noir-border bg-noir-card shadow-lg z-50">
                <button
                  type="button"
                  onClick={() => {
                    onLogout()
                    setShowUserMenu(false)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-all text-red-500 hover:bg-noir-sidebar hover:text-red-400 rounded-lg"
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
