import { useEffect } from 'react'
import type { ReactElement } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ChatLayout } from './components/ChatLayout'
import { LoginPage } from './pages/Login'
import { RegisterPage } from './pages/Register'
import { DashboardPage } from './pages/Dashboard'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { clearAuthSession, getAuthRole, getAuthTokenExpiresAt, hasAuthToken, resolvePostAuthRoute, type AuthRole } from './lib/auth'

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

  return <ChatLayout />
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
        path="/knowledge"
        element={<Navigate to={hasAuthToken() ? resolvePostAuthRoute(currentRole) : '/login'} replace />}
      />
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
