import { Navigate, Route, Routes } from 'react-router-dom'
import { ChatLayout } from './components/ChatLayout'
import { LoginPage } from './pages/Login'
import { RegisterPage } from './pages/Register'
import { AdminDashboardPage } from './pages/AdminDashboard'
import { TeacherDashboardPage } from './pages/TeacherDashboard'
import { StudentDashboardPage } from './pages/StudentDashboard'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { getAuthRole, hasAuthToken, resolvePostAuthRoute } from './lib/auth'

function ProtectedChat() {
  if (!hasAuthToken()) {
    return <Navigate to="/login" replace />
  }

  return <ChatLayout />
}

function App() {
  const currentRole = getAuthRole()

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
