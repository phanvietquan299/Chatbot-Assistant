import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ChatLayout } from './components/ChatLayout'
import { LoginPage } from './pages/Login'
import { RegisterPage } from './pages/Register'
import { AdminDashboardPage } from './pages/AdminDashboard'
import { TeacherDashboardPage } from './pages/TeacherDashboard'
import { StudentLayout } from './components/student/StudentLayout'
import { StudentOverview } from './components/student/StudentOverview'
import { StudentSubjects } from './components/student/StudentSubjects'
import { StudentSchedules } from './components/student/StudentSchedules'
import { StudentQuizzes } from './components/student/StudentQuizzes'
import { StudentResults } from './components/student/StudentResults'
import { StudentDashboardPage } from './pages/StudentDashboard'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { clearAuthSession, getAuthRole, getAuthTokenExpiresAt, hasAuthToken, resolvePostAuthRoute } from './lib/auth'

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
        element={<Navigate to={hasAuthToken() ? resolvePostAuthRoute(currentRole) : '/login'} replace />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/admin/*" element={<AdminDashboardPage />} />
      <Route path="/teacher" element={<TeacherDashboardPage />} />
      <Route path="/student" element={<StudentLayout />}>
        <Route index element={<StudentOverview />} />
        <Route path="subjects" element={<StudentSubjects />} />
        <Route path="schedules" element={<StudentSchedules />} />
        <Route path="quizzes" element={<StudentQuizzes />} />
        <Route path="results" element={<StudentResults />} />
      </Route>
      <Route path="/student" element={<StudentDashboardPage />} />
      <Route path="/subjects/:subjectId" element={<SubjectDetailPage />} />
      <Route
        path="/dashboard"
        element={<Navigate to={hasAuthToken() ? resolvePostAuthRoute(currentRole) : '/login'} replace />}
      />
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
