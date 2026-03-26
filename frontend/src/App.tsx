import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import "./App.css";

type UserRole = "ADMIN" | "TEACHER" | "STUDENT";

function getStoredRole(): UserRole | null {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { role?: string };
    if (parsed.role === "ADMIN" || parsed.role === "TEACHER" || parsed.role === "STUDENT") {
      return parsed.role;
    }
    return null;
  } catch {
    return null;
  }
}

function RoleRedirect() {
  const token = localStorage.getItem("authToken");
  const role = getStoredRole();

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }
  if (role === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }
  if (role === "TEACHER") {
    return <Navigate to="/teacher" replace />;
  }
  return <Navigate to="/student" replace />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<RoleRedirect />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/teacher" element={<TeacherDashboard />} />
        <Route path="/student" element={<StudentDashboard />} />
        <Route path="/" element={<RoleRedirect />} />
        <Route path="*" element={<RoleRedirect />} />
      </Routes>
    </Router>
  );
}

export default App;
