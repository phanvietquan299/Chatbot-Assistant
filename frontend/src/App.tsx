import { useEffect } from 'react'
import type { ReactElement } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ChatPage } from './features/student/chat'
import { QuizPage } from './features/student/quiz'
import { LoginPage, RegisterPage } from './features/auth'
import { DashboardPage } from './pages/Dashboard'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { CoursePage } from './features/teacher/courses/CoursePage'
import { AdminCourseDetailPage } from './features/admin'
import { clearAuthSession, getAuthRole, getAuthTokenExpiresAt, hasAuthToken, resolvePostAuthRoute, type AuthRole } from './shared/lib/auth'

function resolveDashboardEntry(role: AuthRole | null) {
  switch (role) {
    case 'ADMIN':
      return '/admin'
    case 'TEACHER':
      return '/dashboard'
    case 'STUDENT':
      return '/student'
    default:
      return '/login'
  }
}

function RoleProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: AuthRole[]
  children: ReactElement
}) {
  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  const role = getAuthRole()
  if (!role || !allowedRoles.includes(role)) {
    return <Navigate to={resolveDashboardEntry(role)} replace />
  }

  return children
}

function ProtectedChat() {
  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  return <ChatPage />
}

function ProtectedQuiz() {
  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  return <QuizPage />
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const currentRole = getAuthRole()

  useEffect(() => {
    const token = window.localStorage.getItem('authToken')
    const expiresAt = getAuthTokenExpiresAt(token)

    if (!token || !expiresAt) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      clearAuthSession()
      navigate('/login', { replace: true, state: { reason: 'expired' } })
    }, Math.max(expiresAt - Date.now(), 0))

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [location.pathname, navigate])

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={hasAuthToken() ? resolveDashboardEntry(currentRole) : '/login'} replace />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/admin/*"
        element={
          <RoleProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/dashboard/*"
        element={
          <RoleProtectedRoute allowedRoles={['TEACHER']}>
            <DashboardPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/student/*"
        element={
          <RoleProtectedRoute allowedRoles={['STUDENT']}>
            <DashboardPage />
          </RoleProtectedRoute>
        }
      />
      <Route path="/subjects/:subjectId" element={<SubjectDetailPage />} />
      <Route
        path="/teacher/courses/:subjectId"
        element={
          <RoleProtectedRoute allowedRoles={['TEACHER']}>
            <CoursePage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/courses/:subjectId"
        element={
          <RoleProtectedRoute allowedRoles={['ADMIN']}>
            <AdminCourseDetailPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/knowledge"
        element={<Navigate to={hasAuthToken() ? resolvePostAuthRoute(currentRole) : '/login'} replace />}
      />
      <Route path="/quiz/:id" element={<ProtectedQuiz />} />
      <Route
        path="/quiz"
        element={<Navigate to={hasAuthToken() ? resolvePostAuthRoute(currentRole) : '/login'} replace />}
      />
      <Route path="/chat" element={<ProtectedChat />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
