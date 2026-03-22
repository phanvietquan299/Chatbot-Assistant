import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/TeacherDashboard.css";

const API_BASE = "http://localhost:8000";

// ===== SVG ICONS =====
const GraduationIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3z" stroke="#818cf8" strokeWidth="1.8" strokeLinejoin="round" fill="rgba(99,102,241,0.15)"/>
    <path d="M5 13.18v4L12 21l7-3.82v-4L12 17 5 13.18z" stroke="#818cf8" strokeWidth="1.8" strokeLinejoin="round" fill="rgba(99,102,241,0.1)"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <circle cx="11" cy="11" r="7" stroke="#94a3b8" strokeWidth="2"/>
    <path d="M20 20l-3.5-3.5" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const MailIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M22 6l-10 7L2 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const BellIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HomeIcon = ({ active }: { active?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M9 22V12h6v10" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>
);

const BookIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>
);

const DocumentIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const QuizIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M9 11l3 3L22 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const StudentIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const UploadIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M17 8l-5-5-5 5M12 3v12" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ThreeDotsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="5" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
    <circle cx="12" cy="19" r="1.5" fill="currentColor"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HamburgerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M3 12h18M3 6h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

// ===== HELPERS =====
function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function formatDateShort(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
}

function getDocStatus(status: string) {
  switch (status) {
    case "LECTURE": return <span className="rag-status rag-embedded">Bài giảng</span>;
    case "ASSIGNMENT": return <span className="rag-status rag-pending">Bài tập</span>;
    case "EXAM": return <span className="rag-status rag-embedded">Đề thi</span>;
    case "REFERENCE": return <span className="rag-status rag-embedded">Tài liệu</span>;
    default: return <span className="rag-status rag-pending">Khác</span>;
  }
}

function getEnrollmentStatus(status: string) {
  switch (status) {
    case "ACTIVE": return <span className="status-badge status-active">Đang học</span>;
    case "COMPLETED": return <span className="status-badge status-completed">Hoàn thành</span>;
    case "DROPPED": return <span className="status-badge status-dropped">Đã bỏ</span>;
    default: return <span className="status-badge">{status}</span>;
  }
}

// ===== UPLOAD PANEL =====
function UploadPanel({ onClose }: { onClose: () => void }) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [form, setForm] = useState({
    subject: "", title: "", description: "", file_type: "REFERENCE", file: null as File | null,
  });

  useEffect(() => {
    const token = localStorage.getItem("authToken") || "";
    fetch(`${API_BASE}/subjects/manage/`, {
      headers: { "Authorization": `Bearer ${token}` },
    }).then(r => r.json()).then(d => {
      const arr = Array.isArray(d) ? d : (d.results || []);
      setSubjects(arr);
    }).catch(() => {});
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) setForm(p => ({ ...p, file, title: p.title || file.name.replace(/\.[^.]+$/, "") }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) setForm(p => ({ ...p, file, title: p.title || file.name.replace(/\.[^.]+$/, "") }));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.file || !form.title) { setError("Vui lòng chọn file và nhập tiêu đề."); return; }
    setUploading(true); setError(""); setSuccess("");
    const fd = new FormData();
    if (form.subject) fd.append("subject", form.subject);
    fd.append("title", form.title);
    if (form.description) fd.append("description", form.description);
    fd.append("file_type", form.file_type);
    fd.append("file", form.file);
    try {
      const res = await fetch(`${API_BASE}/documents/`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${localStorage.getItem("authToken") || ""}` },
        body: fd,
      });
      if (res.ok) { setSuccess("Tải lên thành công!"); setForm({ subject: "", title: "", description: "", file_type: "REFERENCE", file: null }); }
      else { const d = await res.json(); const first = Object.values(d)[0]; setError(Array.isArray(first) ? first[0] : String(first)); }
    } catch { setError("Lỗi kết nối server."); }
    setUploading(false);
  };

  return (
    <div className="upload-panel">
      <div className="upload-panel-header">
        <h3>Document Upload</h3>
        <button className="upload-panel-close" onClick={onClose}><CloseIcon /></button>
      </div>
      <form className="upload-panel-form" onSubmit={handleUpload}>
        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <div
          className={`drop-zone ${dragging ? "drop-zone-active" : ""}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <UploadIcon />
          <p className="drop-text">Drag-and-drop browse, or</p>
          <label className="browse-btn">
            Browse files
            <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFileChange} style={{ display: "none" }} />
          </label>
          {form.file && <p className="file-name-display">📄 {form.file.name}</p>}
        </div>

        <div className="form-group">
          <label>Tiêu đề tài liệu *</label>
          <input type="text" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="VD: Slide Chương 1" />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Môn học</label>
            <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}>
              <option value="">— Chọn môn —</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Loại tài liệu</label>
            <select value={form.file_type} onChange={e => setForm(p => ({ ...p, file_type: e.target.value }))}>
              <option value="LECTURE">Bài giảng</option>
              <option value="ASSIGNMENT">Bài tập</option>
              <option value="EXAM">Đề thi</option>
              <option value="REFERENCE">Tài liệu tham khảo</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Mô tả</label>
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Mô tả ngắn..." />
        </div>

        <button type="submit" className="btn-upload" disabled={uploading}>
          {uploading ? "Đang tải lên..." : "Tải lên tài liệu"}
        </button>
      </form>
    </div>
  );
}

// ===== TEACHER COURSES SECTION =====
function TeacherCoursesSection({ user, token }: { user: any; token: string | null }) {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const MY_SUBJECTS_API = `${API_BASE}/subjects/manage/`;

  useEffect(() => {
    fetch(MY_SUBJECTS_API, {
      headers: { Authorization: `Bearer ${token || ""}` },
    }).then(r => r.ok ? r.json() : { results: [] })
      .then(d => setSubjects((d.results || d) as any[]))
      .catch(() => setError("Không thể tải danh sách môn học."))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div>
      <div className="documents-section-header">
        <h2>Môn học của tôi</h2>
        <span style={{ fontSize: "13px", color: "#94a3b8" }}>{subjects.length} môn</span>
      </div>
      {error && <div className="alert-error" style={{ margin: "0 0 16px" }}>{error}</div>}
      <div className="courses-grid">
        {loading ? (
          <div className="td-loading" style={{ gridColumn: "1 / -1", padding: "40px", textAlign: "center" }}>Đang tải...</div>
        ) : subjects.length === 0 ? (
          <div className="td-empty" style={{ gridColumn: "1 / -1", padding: "40px", textAlign: "center" }}>Chưa có môn học nào được phân công.</div>
        ) : subjects.map((s: any) => (
          <div key={s.id} className="course-card">
            <div className="course-card-icon">
              <BookIcon />
            </div>
            <div className="course-card-info">
              <div className="course-card-code">{s.subject_code}</div>
              <div className="course-card-name">{s.subject_name}</div>
              <div className="course-card-meta">
                {s.credits} tín chỉ &bull; {(s.teachers as any[])?.length || 0} giáo viên &bull; {(s as any).active_students_count || 0} sinh viên
              </div>
            </div>
          </div>
        ))
      }
      </div>
    </div>
  );
}

// ===== TEACHER PROGRESS SECTION =====
function TeacherProgressSection({ token }: { token: string | null }) {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterSubject, setFilterSubject] = useState<number | "">("");

  useEffect(() => {
    setLoading(true);
    const headers = { Authorization: `Bearer ${token || ""}` };
    Promise.all([
      fetch(`${API_BASE}/subjects/enrollments/`, { headers }).then(r => r.ok ? r.json() : { results: [] }),
      fetch(`${API_BASE}/subjects/manage/`, { headers }).then(r => r.ok ? r.json() : { results: [] }),
    ]).then(([enr, subj]) => {
      setEnrollments((enr.results || enr) as any[]);
      setSubjects((subj.results || subj) as any[]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [token]);

  const filtered = filterSubject
    ? enrollments.filter((e: any) => (e.subject as any)?.id === filterSubject)
    : enrollments;

  const avgGrade = (arr: any[]) => {
    const graded = arr.filter((e: any) => e.grade != null);
    if (graded.length === 0) return "—";
    const avg = graded.reduce((s: number, e: any) => s + e.grade, 0) / graded.length;
    return avg.toFixed(1);
  };

  // Group by subject for summary view
  const bySubject = filtered.reduce((acc: Record<number, any[]>, e: any) => {
    const sid = (e.subject as any)?.id;
    if (!sid) return acc;
    if (!acc[sid]) acc[sid] = [];
    acc[sid].push(e);
    return acc;
  }, {});

  return (
    <div>
      <div className="documents-section-header">
        <h2>Theo dõi sinh viên</h2>
        <select
          className="filter-select"
          value={filterSubject}
          onChange={e => setFilterSubject(e.target.value ? parseInt(e.target.value) : "")}
          style={{ maxWidth: "220px" }}
        >
          <option value="">Tất cả môn</option>
          {subjects.map((s: any) => (
            <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>
          ))}
        </select>
      </div>
      <div className="table-container">
        <table className="docs-table">
          <thead>
            <tr><th>Sinh viên</th><th>Email</th><th>Môn học</th><th>Trạng thái</th><th>Điểm</th><th>Ngày đăng ký</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="td-loading">Đang tải...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="td-empty">Chưa có sinh viên nào.</td></tr>
            ) : filtered.map((e: any) => (
              <tr key={e.id}>
                <td>{(e.student as any)?.full_name || "—"}</td>
                <td style={{ color: "#64748b", fontSize: "13px" }}>{(e.student as any)?.email || "—"}</td>
                <td><strong>{(e.subject as any)?.subject_code || "—"}</strong></td>
                <td>{getEnrollmentStatus(e.status)}</td>
                <td style={{ fontWeight: e.grade != null ? 700 : 400, color: e.grade != null ? "#16a34a" : "#94a3b8" }}>
                  {e.grade != null ? e.grade.toFixed(1) : "—"}
                </td>
                <td className="td-date">{formatDateShort(e.enrolled_date as string)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== MAIN COMPONENT =====
export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [user] = useState(() => {
    const stored = localStorage.getItem("user");
    try { return stored ? JSON.parse(stored) : null; } catch { return null; }
  });
  const [activeNav, setActiveNav] = useState("overview");
  const [showUpload, setShowUpload] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState("");
  const [overviewStats, setOverviewStats] = useState({ subjects: 0, students: 0, totalDocs: 0 });
  const token = localStorage.getItem("authToken");

  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    if (user?.role !== "TEACHER" && user?.role !== "ADMIN") { navigate("/dashboard"); }
  }, [navigate, token, user]);

  useEffect(() => {
    const loadDocs = async () => {
      setLoadingDocs(true);
      setDocsError("");
      try {
        const headers = { Authorization: `Bearer ${token || ""}` };
        const [docRes, enrollRes] = await Promise.all([
          fetch(`${API_BASE}/documents/`, { headers }),
          fetch(`${API_BASE}/subjects/enrollments/`, { headers }),
        ]);
        const docJson = docRes.ok ? await docRes.json() : [];
        const enrollJson = enrollRes.ok ? await enrollRes.json() : [];
        const docsArr: any[] = Array.isArray(docJson) ? docJson.slice(0, 10) : ((docJson as any).results || []);
        const enrollArr: any[] = Array.isArray(enrollJson) ? enrollJson : ((enrollJson as any).results || []);
        const uniqueStudents = new Set(enrollArr.map((e: any) => (e.student as any)?.id));
        const uniqueSubjects = new Set(enrollArr.map((e: any) => (e.subject as any)?.id));
        setDocuments(docsArr);
        setOverviewStats({ subjects: uniqueSubjects.size, students: uniqueStudents.size, totalDocs: docsArr.length });
      } catch { setDocsError("Không thể kết nối server."); }
      finally { setLoadingDocs(false); }
    };
    loadDocs();
  }, [token]);

  const displayName = user?.full_name || user?.email || "Teacher";

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const navItems = [
    { id: "overview", label: "Overview", icon: <HomeIcon active /> },
    { id: "courses", label: "My Courses", icon: <BookIcon /> },
    { id: "documents", label: "Manage Documents", icon: <DocumentIcon /> },
    { id: "quiz", label: "Quiz Bank", icon: <QuizIcon /> },
    { id: "progress", label: "Student Progress", icon: <StudentIcon /> },
  ];

  const handleOpenAIChat = () => navigate("/dashboard");

  return (
    <div className="teacher-page">
      {/* Backdrop for mobile */}
      <div className={`sidebar-backdrop ${mobileOpen ? "visible" : ""}`} onClick={() => setMobileOpen(false)} />

      {/* ===== SIDEBAR ===== */}
      <aside className={`teacher-sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="teacher-sidebar-brand">
          <GraduationIcon />
          <span>Teacher Dashboard</span>
        </div>

        <nav className="teacher-nav">
          {navItems.map(item => (
            <button
              key={item.id}
              className={`teacher-nav-item ${activeNav === item.id ? "active" : ""}`}
              onClick={() => { setActiveNav(item.id); setMobileOpen(false); }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="teacher-sidebar-footer">
          <button className="teacher-chat-btn" onClick={handleOpenAIChat}>
            <ChatIcon /> AI Chat
          </button>
          <button className="teacher-sidebar-logout" onClick={handleLogout}>
            <LogoutIcon />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* ===== MAIN AREA ===== */}
      <div className="teacher-main">
        {/* Top Navbar */}
        <div className="teacher-topbar">
          <button className="sidebar-hamburger" onClick={() => setMobileOpen(!mobileOpen)}>
            <HamburgerIcon />
          </button>
          <div className="topbar-search">
            <SearchIcon />
            <input type="text" placeholder="Search" />
          </div>
          <div className="topbar-right">
            <button className="topbar-icon-btn"><MailIcon /></button>
            <button className="topbar-icon-btn">
              <BellIcon />
              <span className="notification-badge">3</span>
            </button>
            <div className="topbar-profile">
              <div className="topbar-avatar">{getInitials(displayName)}</div>
              <div className="topbar-user-info">
                <span className="topbar-user-name">{displayName}</span>
                <span className="topbar-user-role">Teacher</span>
              </div>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="teacher-content">
          {/* Overview Tab */}
          {activeNav === "overview" && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">My Courses: Advanced Programming</h1>
                  <p className="page-subtitle">Quản lý tài liệu và theo dõi tiến độ học tập</p>
                </div>
              </div>

              <div className="summary-cards">
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"/>
                      <circle cx="9" cy="7" r="4" stroke="#3b82f6" strokeWidth="2"/>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <div className="stat-value">{overviewStats.students}</div>
                    <div className="stat-label">Sinh viên theo dõi</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="#6366f1" strokeWidth="2"/>
                      <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="#6366f1" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <div className="stat-value">{documents.length}</div>
                    <div className="stat-label">Tài liệu đã tải</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2V3z" stroke="#a855f7" strokeWidth="2"/>
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7V3z" stroke="#a855f7" strokeWidth="2"/>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <div className="stat-value">{overviewStats.subjects}</div>
                    <div className="stat-label">Môn học giảng dạy</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M18 20V10M12 20V4M6 20v-6" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <div className="stat-value">{overviewStats.totalDocs}</div>
                    <div className="stat-label">Tài liệu đã tải</div>
                  </div>
                </div>
              </div>

              <div className="docs-layout">
                <div className="documents-section">
                  <div className="documents-section-header">
                    <h2>Subject Documents</h2>
                    <button className="btn-upload-new" onClick={() => setShowUpload(true)}>+ Upload New</button>
                  </div>
                  <div className="table-container">
                    <table className="docs-table">
                      <thead>
                        <tr>
                          <th>File Name</th>
                          <th>Type</th>
                          <th>Added Date</th>
                          <th>RAG Status</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingDocs ? (
                          <tr><td colSpan={5} className="td-loading">Đang tải dữ liệu...</td></tr>
                        ) : docsError ? (
                          <tr><td colSpan={5} className="td-error">{docsError}</td></tr>
                        ) : documents.length === 0 ? (
                          <tr><td colSpan={5} className="td-empty">Chưa có tài liệu nào. Nhấn "Upload New" để tải lên.</td></tr>
                        ) : (
                          documents.map(doc => (
                            <tr key={doc.id}>
                              <td className="td-filename">{doc.title as string}</td>
                              <td><span className="doc-type-badge">{(doc.file_type as string).toUpperCase()}</span></td>
                              <td className="td-date">{formatDate(doc.created_at as string)}</td>
                              <td>{getRagStatus("pending")}</td>
                              <td className="td-actions"><button className="action-btn"><ThreeDotsIcon /></button></td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="upload-panel-wrapper">
                  <UploadPanel onClose={() => setShowUpload(false)} />
                </div>
              </div>
            </>
          )}

          {/* My Courses Tab */}
          {activeNav === "courses" && <TeacherCoursesSection user={user} token={token} />}

          {/* Documents Tab */}
          {activeNav === "documents" && (
            <div className="documents-section">
              <div className="documents-section-header">
                <h2>Manage Documents</h2>
                <button className="btn-upload-new" onClick={() => setShowUpload(true)}>+ Upload New</button>
              </div>
              <div className="table-container">
                <table className="docs-table">
                  <thead>
                    <tr><th>File Name</th><th>Type</th><th>Added Date</th><th>RAG Status</th><th></th></tr>
                  </thead>
                  <tbody>
                    {loadingDocs ? (
                      <tr><td colSpan={5} className="td-loading">Đang tải...</td></tr>
                    ) : documents.length === 0 ? (
                      <tr><td colSpan={5} className="td-empty">Chưa có tài liệu nào.</td></tr>
                    ) : documents.map(doc => (
                      <tr key={doc.id}>
                        <td className="td-filename">{doc.title as string}</td>
                        <td><span className="doc-type-badge">{(doc.file_type as string).toUpperCase()}</span></td>
                        <td className="td-date">{formatDate(doc.created_at as string)}</td>
                        <td>{getRagStatus("pending")}</td>
                        <td className="td-actions"><button className="action-btn"><ThreeDotsIcon /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Quiz Bank Tab */}
          {activeNav === "quiz" && (
            <div className="documents-section">
              <div className="documents-section-header">
                <h2>Quiz Bank</h2>
                <button className="btn-upload-new">+ Create Quiz</button>
              </div>
              <div className="table-container">
                <table className="docs-table">
                  <thead>
                    <tr><th>Quiz Title</th><th>Subject</th><th>Questions</th><th>Status</th><th></th></tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="td-empty" style={{ padding: "40px", textAlign: "center" }}>
                        Chưa có quiz nào. Nhấn "Create Quiz" để tạo mới.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Student Progress Tab */}
          {activeNav === "progress" && <TeacherProgressSection token={token} />}
        </div>
      </div>
    </div>
  );
}
