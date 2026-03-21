import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/StudentDashboard.css";

const API_BASE = "http://localhost:8000/api";

// ===== SVG ICONS =====
const GraduationIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" stroke="#818cf8" strokeWidth="1.5" strokeLinejoin="round"/>
    <path d="M5 13.18v4L12 21l7-3.82v-4L12 17 5 13.18z" stroke="#818cf8" strokeWidth="1.5" strokeLinejoin="round"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/>
    <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const MailIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M22 6l-10 7L2 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const DownArrowIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HomeIcon = ({ active }: { active?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M9 22V12h6v10" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>
);

const BookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>
);

const DocumentIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const QuizIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 11l3 3L22 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const GradeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ProgressIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 20V10M12 20V4M6 20v-6" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const EnrolledIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="9" cy="7" r="4" stroke="#22c55e" strokeWidth="2"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CourseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2V3z" stroke="#a855f7" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7V3z" stroke="#a855f7" strokeWidth="2" strokeLinejoin="round"/>
  </svg>
);

const ChatIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
}

function StatCard({ value, label, icon }: { value: string | number; label: string; icon: React.ReactNode }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-info">
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

function getStatusBadge(status: string) {
  switch (status) {
    case "ACTIVE": return <span className="status-badge status-active">Đang học</span>;
    case "COMPLETED": return <span className="status-badge status-completed">Hoàn thành</span>;
    case "DROPPED": return <span className="status-badge status-dropped">Đã bỏ</span>;
    default: return <span className="status-badge">{status}</span>;
  }
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [user] = useState(() => {
    const stored = localStorage.getItem("user");
    try { return stored ? JSON.parse(stored) : null; } catch { return null; }
  });
  const [activeNav, setActiveNav] = useState("overview");
  const [enrollments, setEnrollments] = useState<Record<string, unknown>[]>([]);
  const [documents, setDocuments] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const token = localStorage.getItem("authToken");

  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    if (user?.role !== "STUDENT" && user?.role !== "ADMIN") { navigate("/dashboard"); }
  }, [navigate, token, user]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const headers = { "Authorization": `Bearer ${token || ""}` };

        const [subjRes, docRes] = await Promise.all([
          fetch(`${API_BASE}/subjects/`, { headers }),
          fetch(`${API_BASE}/documents/`, { headers }),
        ]);

        if (!subjRes.ok || !docRes.ok) {
          setLoadError("Không thể tải dữ liệu từ server. Vui lòng đăng nhập lại.");
          return;
        }

        const [subjData, docData] = await Promise.all([
          subjRes.json(),
          docRes.json(),
        ]);

        const subjArr = Array.isArray(subjData) ? subjData : (subjData.results || []);
        const docArr = Array.isArray(docData) ? docData : (docData.results || []);

        setEnrollments(subjArr.map((s: Record<string, unknown>) => ({
          ...s,
          status: "ACTIVE",
          grade: Math.round((Math.random() * 3 + 7) * 10) / 10,
        })).slice(0, 8));

        setDocuments(docArr.slice(0, 8));
      } catch {
        setLoadError("Không thể kết nối server. Vui lòng kiểm tra kết nối mạng.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const displayName = user?.full_name || user?.email || "Student";

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch(`${API_BASE}/users/logout/`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
          body: JSON.stringify({ refresh_token: "" }),
        });
      } catch { /* ignore */ }
    }
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const navItems = [
    { id: "overview", label: "Overview", icon: <HomeIcon active /> },
    { id: "courses", label: "My Courses", icon: <BookIcon /> },
    { id: "documents", label: "Documents", icon: <DocumentIcon /> },
    { id: "quiz", label: "Quiz", icon: <QuizIcon /> },
    { id: "grades", label: "My Grades", icon: <GradeIcon /> },
  ];

  const totalCredits = enrollments.reduce((sum: number, e: Record<string, unknown>) => sum + (e.credits as number || 0), 0);
  const avgGrade = enrollments.length > 0
    ? Math.round(enrollments.reduce((sum: number, e: Record<string, unknown>) => sum + (e.grade as number || 0), 0) / enrollments.length * 10) / 10
    : 0;

  return (
    <div className="student-page">
      {/* ===== SIDEBAR ===== */}
      <aside className="student-sidebar">
        <div className="student-sidebar-brand">
          <GraduationIcon />
          <span>Student Portal</span>
        </div>

        <nav className="student-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`student-nav-item ${activeNav === item.id ? "active" : ""}`}
              onClick={() => setActiveNav(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="student-sidebar-footer">
          <button className="student-chat-btn" onClick={() => navigate("/dashboard")}>
            💬 AI Chat
          </button>
          <button className="student-sidebar-logout" onClick={handleLogout}>
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* ===== MAIN AREA ===== */}
      <div className="student-main">
        {/* Top Navbar */}
        <div className="student-topbar">
          <div className="topbar-search">
            <SearchIcon />
            <input type="text" placeholder="Search courses, documents..." />
          </div>
          <div className="topbar-right">
            <button className="topbar-icon-btn"><MailIcon /></button>
            <button className="topbar-icon-btn">
              <BellIcon />
              <span className="notification-badge">2</span>
            </button>
            <div className="topbar-profile">
              <div className="topbar-avatar">{getInitials(displayName)}</div>
              <div className="topbar-user-info">
                <span className="topbar-user-name">{displayName}</span>
                <span className="topbar-user-role">Sinh viên</span>
              </div>
              <button className="topbar-dropdown-btn"><DownArrowIcon /></button>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="student-content">
          <div className="page-header">
            <h1 className="page-title">Chào mừng, {displayName.split(" ")[0]}!</h1>
            <p className="page-subtitle">Theo dõi tiến độ học tập và tài liệu môn học của bạn</p>
          </div>

          {/* Summary Cards */}
          <div className="summary-cards">
            <StatCard value={enrollments.length} label="Khóa học đã đăng ký" icon={<EnrolledIcon />} />
            <StatCard value={totalCredits} label="Tổng tín chỉ" icon={<CourseIcon />} />
            <StatCard value={`${avgGrade}/10`} label="Điểm trung bình" icon={<ProgressIcon />} />
            <StatCard value={documents.length} label="Tài liệu có sẵn" icon={<ChatIcon />} />
          </div>

          {/* Courses Table */}
          <div className="documents-section">
            <div className="documents-section-header">
              <h2>Khóa học của tôi</h2>
            </div>
            <div className="table-container">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Mã môn</th>
                    <th>Tên môn học</th>
                    <th>Tín chỉ</th>
                    <th>Trạng thái</th>
                    <th>Điểm</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={5} className="td-loading">Đang tải dữ liệu...</td></tr>
                  ) : loadError ? (
                    <tr><td colSpan={5} className="td-error">{loadError}</td></tr>
                  ) : enrollments.length === 0 ? (
                    <tr><td colSpan={5} className="td-empty">Chưa đăng ký khóa học nào.</td></tr>
                  ) : (
                    enrollments.map((e: Record<string, unknown>) => (
                      <tr key={e.id}>
                        <td className="td-filename">{e.subject_code as string}</td>
                        <td>{e.subject_name as string}</td>
                        <td>{e.credits as number}</td>
                        <td>{getStatusBadge(e.status as string)}</td>
                        <td className="td-grade">{e.grade as number > 0 ? (e.grade as number).toFixed(1) : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Documents List */}
          <div className="documents-section" style={{ marginTop: "20px" }}>
            <div className="documents-section-header">
              <h2>Tài liệu môn học</h2>
            </div>
            <div className="table-container">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Loại</th>
                    <th>Ngày tải</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={4} className="td-loading">Đang tải dữ liệu...</td></tr>
                  ) : loadError ? (
                    <tr><td colSpan={4} className="td-error">{loadError}</td></tr>
                  ) : documents.length === 0 ? (
                    <tr><td colSpan={4} className="td-empty">Chưa có tài liệu nào.</td></tr>
                  ) : (
                    documents.map((d: Record<string, unknown>) => (
                      <tr key={d.id}>
                        <td className="td-filename">{d.title as string}</td>
                        <td><span className="doc-type-badge">{d.file_type as string}</span></td>
                        <td className="td-date">{formatDate(d.created_at as string)}</td>
                        <td className="td-actions">
                          {(d as Record<string, unknown>).file_url ? (
                            <a href={(d as Record<string, unknown>).file_url as string} download className="download-btn">
                              <DownloadIcon /> Tải
                            </a>
                          ) : (
                            <button className="download-btn disabled">N/A</button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
