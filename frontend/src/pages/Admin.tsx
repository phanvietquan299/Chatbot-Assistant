import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Admin.css";

const API_BASE = "http://localhost:8000";
const USER_API = `${API_BASE}/users`;
const SUBJECT_API = `${API_BASE}/subjects/manage`;
const DOCUMENT_API = `${API_BASE}/documents`;

function getHeaders() {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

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

const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>
    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HomeIcon = ({ active }: { active?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M9 22V12h6v10" stroke={active ? "#818cf8" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round"/>
  </svg>
);

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const SubjectIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <rect x="2" y="7" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M12 12v4M10 14h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const FileIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M12 18v-6M9 15l3 3 3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const SettingsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="currentColor" strokeWidth="1.8"/>
  </svg>
);

const LogIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.8"/>
    <path d="M8 13h8M8 17h8M8 9h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const PlusIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
  </svg>
);

const EditIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const LogoutIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const HamburgerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path d="M3 12h18M3 6h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

// ===== HELPERS =====
function getRoleBadge(role: string) {
  switch (role) {
    case "ADMIN": return <span className="badge badge-admin">Admin</span>;
    case "TEACHER": return <span className="badge badge-teacher">GV</span>;
    case "STUDENT": return <span className="badge badge-student">SV</span>;
    default: return <span className="badge">{role}</span>;
  }
}

function getDocTypeBadge(type: string) {
  const map: Record<string, string> = {
    LECTURE: "Bài giảng",
    ASSIGNMENT: "Bài tập",
    EXAM: "Đề thi",
    REFERENCE: "Tài liệu",
    OTHER: "Khác",
  };
  return <span className="badge badge-doc">{map[type] || type}</span>;
}

function formatDate(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function formatDateTime(dateStr: string) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
}

// ===== OVERVIEW TAB =====
function OverviewTab({ stats }: { stats: any }) {
  const recentActions = [
    { action: "Added Teacher: John Doe", user: "Admin", time: "2026-03-21T20:08:00Z" },
    { action: "Created Subject: Advanced Programming", user: "Admin", time: "2026-03-21T17:33:00Z" },
    { action: "Model updated to GPT-4", user: "Admin", time: "2026-03-21T15:32:00Z" },
    { action: "Added 5 new students", user: "Admin", time: "2026-03-20T14:10:00Z" },
    { action: "Uploaded 3 documents", user: "Teacher", time: "2026-03-20T10:00:00Z" },
  ];

  const activityData = [
    { day: "Sun", value: 20 },
    { day: "Mon", value: 110 },
    { day: "Tue", value: 45 },
    { day: "Wed", value: 115 },
    { day: "Thu", value: 40 },
    { day: "Fri", value: 150 },
    { day: "Sat", value: 80 },
  ];
  const maxVal = Math.max(...activityData.map(d => d.value));

  return (
    <div className="tab-content">
      {/* Stats Row */}
      <div className="admin-stats-row">
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: "rgba(59,130,246,0.1)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="9" cy="7" r="4" stroke="#3b82f6" strokeWidth="2"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="admin-stat-info">
            <div className="admin-stat-value">{stats.totalStudents}</div>
            <div className="admin-stat-label">Total Students</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: "rgba(34,197,94,0.1)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="3" width="20" height="14" rx="2" stroke="#22c55e" strokeWidth="2"/>
              <path d="M8 21h8M12 17v4" stroke="#22c55e" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="admin-stat-info">
            <div className="admin-stat-value">{stats.totalTeachers}</div>
            <div className="admin-stat-label">Active Teachers</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: "rgba(168,85,247,0.1)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2V3z" stroke="#a855f7" strokeWidth="2"/>
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7V3z" stroke="#a855f7" strokeWidth="2"/>
            </svg>
          </div>
          <div className="admin-stat-info">
            <div className="admin-stat-value">{stats.totalSubjects}</div>
            <div className="admin-stat-label">Subjects Created</div>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: "rgba(59,130,246,0.1)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="#3b82f6" strokeWidth="2"/>
              <path d="M14 2v6h6" stroke="#3b82f6" strokeWidth="2"/>
            </svg>
          </div>
          <div className="admin-stat-info">
            <div className="admin-stat-value">{stats.totalDocs}</div>
            <div className="admin-stat-label">Documents Uploaded</div>
          </div>
        </div>
      </div>

      {/* Chart + Table Row */}
      <div className="admin-overview-grid">
        {/* Activity Chart */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">System Activity</h3>
            <select className="admin-card-select">
              <option>Past 7 days</option>
              <option>Past 30 days</option>
            </select>
          </div>
          <div className="chart-container">
            <div className="chart-y-label">Chat Queries</div>
            <div className="chart-area">
              <div className="chart-y-axis">
                {[maxVal, Math.round(maxVal * 0.75), Math.round(maxVal * 0.5), Math.round(maxVal * 0.25), 0].map(v => (
                  <div key={v} className="chart-y-tick">{v}</div>
                ))}
              </div>
              <div className="chart-bars">
                {activityData.map((d, i) => (
                  <div key={d.day} className="chart-bar-col">
                    <div
                      className="chart-bar"
                      style={{ height: `${(d.value / maxVal) * 100}%` }}
                      title={`${d.day}: ${d.value} queries`}
                    />
                    <div className="chart-bar-label">{d.day}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Actions Table */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Recent Admin Actions</h3>
          </div>
          <table className="admin-actions-table">
            <thead>
              <tr>
                <th>Action</th>
                <th>By</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {recentActions.map((a, i) => (
                <tr key={i}>
                  <td>{a.action}</td>
                  <td><span className={`badge badge-${a.user.toLowerCase()}`}>{a.user}</span></td>
                  <td className="td-time">{formatDateTime(a.time)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ===== USERS TAB =====
function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any | null>(null);
  const [filterRole, setFilterRole] = useState("");
  const [form, setForm] = useState({ email: "", full_name: "", phone: "", role: "STUDENT", password: "" });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${USER_API}/manage/`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.results || data);
      }
    } catch { setError("Không thể tải danh sách người dùng.") }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const openCreate = () => {
    setEditUser(null);
    setForm({ email: "", full_name: "", phone: "", role: "STUDENT", password: "" });
    setShowModal(true);
  };

  const openEdit = (user: any) => {
    setEditUser(user);
    setForm({ email: user.email as string, full_name: (user.full_name as string) || "", phone: (user.phone as string) || "", role: user.role as string, password: "" });
    setShowModal(true);
  };

  const handleSave = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body: any = { email: form.email, full_name: form.full_name, phone: form.phone, role: form.role };
      if (form.password) body.password = form.password;
      const url = editUser ? `${USER_API}/manage/${editUser.id}/` : `${USER_API}/manage/`;
      const method = editUser ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: getHeaders(), body: JSON.stringify(body) });
      if (res.ok) { setShowModal(false); fetchUsers(); }
      else {
        const data = await res.json();
        const firstErr = Object.values(data)[0];
        setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr));
      }
    } catch { setError("Lỗi kết nối server.") }
    setSaving(false);
  };

  const filtered = filterRole ? users.filter(u => u.role === filterRole) : users;

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Quản lý người dùng</h2>
        <div className="tab-header-right">
          <select className="filter-select" value={filterRole} onChange={e => setFilterRole(e.target.value)}>
            <option value="">Tất cả vai trò</option>
            <option value="STUDENT">Sinh viên</option>
            <option value="TEACHER">Giáo viên</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button className="btn-primary" onClick={openCreate}><PlusIcon /> Thêm người dùng</button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Điện thoại</th>
              <th>Ngày tạo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center">Đang tải...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center">Chưa có người dùng nào.</td></tr>
            ) : (
              filtered.map(u => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.full_name || "—"}</td>
                  <td>{u.email}</td>
                  <td>{getRoleBadge(u.role as string)}</td>
                  <td>{u.phone || "—"}</td>
                  <td>{formatDate(u.created_at as string)}</td>
                  <td>
                    <button className="btn-icon" onClick={() => openEdit(u)} title="Sửa"><EditIcon /></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal-box">
            <h3>{editUser ? "Sửa người dùng" : "Thêm người dùng"}</h3>
            <form onSubmit={handleSave}>
              {error && <div className="alert-error">{error}</div>}
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required disabled={!!editUser} />
              </div>
              <div className="form-group">
                <label>Họ và tên</label>
                <input type="text" value={form.full_name} onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input type="tel" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Vai trò</label>
                <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}>
                  <option value="STUDENT">Sinh viên</option>
                  <option value="TEACHER">Giáo viên</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label>{editUser ? "Mật khẩu mới (bỏ trống nếu không đổi)" : "Mật khẩu *"}</label>
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required={!editUser} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== SUBJECTS TAB =====
function SubjectsTab() {
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editSubject, setEditSubject] = useState<any | null>(null);
  const [form, setForm] = useState({ subject_code: "", subject_name: "", description: "", credits: 3 });
  const [saving, setSaving] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUBJECT_API}/`, { headers: getHeaders() });
      if (res.ok) { const data = await res.json(); setSubjects(data.results || data); }
    } catch { setError("Không thể tải danh sách môn học.") }
    setLoading(false);
  };

  useEffect(() => { fetchSubjects(); }, []);

  const openCreate = () => { setEditSubject(null); setForm({ subject_code: "", subject_name: "", description: "", credits: 3 }); setShowModal(true); };
  const openEdit = (s: any) => { setEditSubject(s); setForm({ subject_code: s.subject_code as string, subject_name: s.subject_name as string, description: (s.description as string) || "", credits: s.credits as number }); setShowModal(true); };

  const handleSave = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setSaving(true); setError("");
    try {
      const url = editSubject ? `${SUBJECT_API}/${editSubject.id}/` : `${SUBJECT_API}/`;
      const method = editSubject ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: getHeaders(), body: JSON.stringify(form) });
      if (res.ok) { setShowModal(false); fetchSubjects(); }
      else { const data = await res.json(); const firstErr = Object.values(data)[0]; setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr)); }
    } catch { setError("Lỗi kết nối server.") }
    setSaving(false);
  };

  const handleImport = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!importFile) { setError("Vui lòng chọn file Excel (.xlsx)."); return; }
    setImporting(true); setError(""); setSuccessMsg("");
    const fd = new FormData();
    fd.append("file", importFile);
    try {
      const res = await fetch(`${SUBJECT_API}/import-excel/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("authToken") || ""}` },
        body: fd,
      });
      const d = await res.json();
      if (res.ok) {
        setSuccessMsg(`Đã nhập thành công! ${JSON.stringify(d.imported || d)}`);
        setShowImport(false);
        setImportFile(null);
        fetchSubjects();
      } else {
        const firstErr = Object.values(d)[0];
        setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr));
      }
    } catch { setError("Lỗi kết nối server.") }
    setImporting(false);
  };

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Quản lý môn học</h2>
        <div className="tab-header-right">
          <button className="btn-secondary" onClick={() => setShowImport(!showImport)}>
            📊 {showImport ? "Đóng" : "Import Excel"}
          </button>
          <button className="btn-primary" onClick={openCreate}><PlusIcon /> Thêm môn học</button>
        </div>
      </div>

      {/* Import Excel Form */}
      {showImport && (
        <div className="import-section">
          <h3>Nhập từ file Excel</h3>
          <p className="import-hint">File cần có các cột: <code>subject_code</code>, <code>subject_name</code>, <code>credits</code>, <code>description</code>, <code>teacher_emails</code>, <code>student_email</code> (sheet "enrollments").</p>
          <form className="import-form" onSubmit={handleImport}>
            {error && <div className="alert-error">{error}</div>}
            {successMsg && <div className="alert-success">{successMsg}</div>}
            <div className="import-row">
              <div className="form-group">
                <label>File Excel (.xlsx) *</label>
                <input
                  type="file"
                  accept=".xlsx"
                  onChange={e => setImportFile(e.target.files?.[0] || null)}
                  required
                />
                {importFile && <span className="file-name">📄 {importFile.name}</span>}
              </div>
              <button type="submit" className="btn-primary" disabled={importing}>
                {importing ? "Đang nhập..." : "Nhập dữ liệu"}
              </button>
            </div>
          </form>
        </div>
      )}

      {error && !showImport && <div className="alert-error">{error}</div>}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã môn</th>
              <th>Tên môn học</th>
              <th>Tín chỉ</th>
              <th>GV phụ trách</th>
              <th>SV đăng ký</th>
              <th>Ngày tạo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={7} className="text-center">Đang tải...</td></tr>
             : subjects.length === 0 ? <tr><td colSpan={7} className="text-center">Chưa có môn học nào.</td></tr>
             : subjects.map(s => (
                <tr key={s.id}>
                  <td><strong>{s.subject_code}</strong></td>
                  <td>{s.subject_name}</td>
                  <td>{s.credits}</td>
                  <td>{Array.isArray(s.teachers) ? `${(s.teachers as unknown[]).length} GV` : "—"}</td>
                  <td>{(s.active_students_count as number) ?? 0}</td>
                  <td>{formatDate(s.created_at as string)}</td>
                  <td><button className="btn-icon" onClick={() => openEdit(s)} title="Sửa"><EditIcon /></button></td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal-box">
            <h3>{editSubject ? "Sửa môn học" : "Thêm môn học"}</h3>
            <form onSubmit={handleSave}>
              {error && <div className="alert-error">{error}</div>}
              <div className="form-row">
                <div className="form-group">
                  <label>Mã môn học *</label>
                  <input type="text" value={form.subject_code} onChange={e => setForm(p => ({ ...p, subject_code: e.target.value }))} required disabled={!!editSubject} placeholder="VD: CS101" />
                </div>
                <div className="form-group">
                  <label>Số tín chỉ *</label>
                  <input type="number" min="1" max="6" value={form.credits} onChange={e => setForm(p => ({ ...p, credits: parseInt(e.target.value) }))} required />
                </div>
              </div>
              <div className="form-group">
                <label>Tên môn học *</label>
                <input type="text" value={form.subject_name} onChange={e => setForm(p => ({ ...p, subject_name: e.target.value }))} required placeholder="VD: Nhập môn lập trình" />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Mô tả môn học..." />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== DOCUMENTS TAB =====
function DocumentsTab() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [filterSubject, setFilterSubject] = useState<number | "">("");
  const [form, setForm] = useState({ subject: "", title: "", description: "", file_type: "REFERENCE", file: null as File | null });

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const url = filterSubject ? `${DOCUMENT_API}/?subject=${filterSubject}` : `${DOCUMENT_API}/`;
      const res = await fetch(url, { headers: getHeaders() });
      if (res.ok) { const data = await res.json(); setDocuments(data.results || data); }
    } catch { setError("Không thể tải danh sách tài liệu.") }
    setLoading(false);
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch(`${SUBJECT_API}/`, { headers: getHeaders() });
      if (res.ok) { const data = await res.json(); setSubjects(data.results || data); }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchDocuments(); fetchSubjects(); }, []);
  useEffect(() => { fetchDocuments(); }, [filterSubject]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) setForm(p => ({ ...p, file, title: p.title || file.name.replace(/\.[^.]+$/, "") }));
  };

  const handleUpload = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!form.file || !form.subject || !form.title) { setError("Vui lòng chọn môn học, nhập tiêu đề và chọn file."); return; }
    setUploading(true); setError("");
    const data = new FormData();
    data.append("subject", form.subject);
    data.append("title", form.title);
    if (form.description) data.append("description", form.description);
    data.append("file_type", form.file_type);
    data.append("file", form.file);
    const token = localStorage.getItem("authToken");
    try {
      const res = await fetch(`${DOCUMENT_API}/`, {
        method: "POST",
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: data,
      });
      if (res.ok) { setForm({ subject: "", title: "", description: "", file_type: "REFERENCE", file: null }); fetchDocuments(); }
      else { const errData = await res.json(); const firstErr = Object.values(errData)[0]; setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr)); }
    } catch { setError("Lỗi kết nối server.") }
    setUploading(false);
  };

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Tài liệu môn học</h2>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value ? parseInt(e.target.value) : "")} className="filter-select">
          <option value="">Tất cả môn học</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>)}
        </select>
      </div>

      {/* Upload Form */}
      <div className="upload-section">
        <h3>Tải lên tài liệu mới</h3>
        <form className="upload-form" onSubmit={handleUpload}>
          {error && <div className="alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>Môn học *</label>
              <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required>
                <option value="">— Chọn môn học —</option>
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
            <label>Tiêu đề tài liệu *</label>
            <input type="text" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required placeholder="VD: Slide Chương 1" />
          </div>
          <div className="form-group">
            <label>Mô tả</label>
            <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Mô tả ngắn..." />
          </div>
          <div className="form-group">
            <label>File (PDF, DOCX, TXT) *</label>
            <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFileChange} required={!form.file} />
            {form.file && <span className="file-name">📄 {form.file.name}</span>}
          </div>
          <button type="submit" className="btn-primary" disabled={uploading}>{uploading ? "Đang tải lên..." : "Tải lên tài liệu"}</button>
        </form>
      </div>

      {/* Document List */}
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tiêu đề</th>
              <th>Môn học</th>
              <th>Loại</th>
              <th>Người tải</th>
              <th>Ngày tải</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={5} className="text-center">Đang tải...</td></tr>
             : documents.length === 0 ? <tr><td colSpan={5} className="text-center">Chưa có tài liệu nào.</td></tr>
             : documents.map(d => (
                <tr key={d.id}>
                  <td><div className="doc-title-cell"><span className="doc-title">{d.title}</span>{d.description && <small className="doc-desc">{d.description}</small>}</div></td>
                  <td>{typeof d.subject === "object" ? (d.subject as any)?.subject_code : (subjects.find(s => s.id === d.subject)?.subject_code as string) || "—"}</td>
                  <td>{getDocTypeBadge(d.file_type as string)}</td>
                  <td>{typeof d.uploaded_by === "object" ? (d.uploaded_by as any)?.full_name || "—" : "—"}</td>
                  <td>{formatDate(d.created_at as string)}</td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== SYSTEM LOGS TAB =====
function LogsTab() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/activity-logs/`, { headers: getHeaders() })
      .then(r => r.ok ? r.json() : { results: [] })
      .then(d => setLogs((d.results || d).slice(0, 50)))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Nhật ký hệ thống</h2>
      </div>
      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Người dùng</th>
              <th>Hành động</th>
              <th>Chi tiết</th>
              <th>Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={4} className="text-center">Đang tải...</td></tr>
             : logs.length === 0 ? <tr><td colSpan={4} className="text-center">Chưa có nhật ký nào.</td></tr>
             : logs.map(l => (
                <tr key={l.id}>
                  <td>{typeof l.user === "object" ? (l.user as any)?.full_name || "—" : "—"}</td>
                  <td>{l.action || l.description || "—"}</td>
                  <td className="log-detail">{l.details || "—"}</td>
                  <td className="td-time">{formatDateTime(l.created_at as string || l.timestamp as string)}</td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== MAIN ADMIN PAGE =====
export default function Admin() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("overview");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [stats, setStats] = useState({ totalStudents: 0, totalTeachers: 0, totalSubjects: 0, totalDocs: 0 });

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const u = JSON.parse(stored);
        if (u.role !== "ADMIN") { navigate("/dashboard"); return; }
      } catch { navigate("/login"); }
    } else { navigate("/login"); }
  }, [navigate]);

  // Load overview stats
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const headers = { Authorization: `Bearer ${token || ""}` };
    Promise.all([
      fetch(`${USER_API}/manage/`, { headers }).then(r => r.ok ? r.json() : { results: [] }),
      fetch(`${SUBJECT_API}/`, { headers }).then(r => r.ok ? r.json() : { results: [] }),
      fetch(`${DOCUMENT_API}/`, { headers }).then(r => r.ok ? r.json() : { results: [] }),
    ]).then(([users, subjects, docs]) => {
      const userArr = (users.results || users) as any[];
      const subjArr = (subjects.results || subjects) as any[];
      const docArr = (docs.results || docs) as any[];
      setStats({
        totalStudents: userArr.filter(u => u.role === "STUDENT").length,
        totalTeachers: userArr.filter(u => u.role === "TEACHER").length,
        totalSubjects: subjArr.length,
        totalDocs: docArr.length,
      });
    }).catch(() => {});
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const stored = localStorage.getItem("user");
  const user = stored ? JSON.parse(stored) : null;
  const displayName = user?.full_name || user?.email || "Admin";

  const navItems = [
    { id: "overview", label: "Overview", icon: <HomeIcon active /> },
    { id: "users", label: "User Management", icon: <UserIcon />, sub: ["Students", "Teachers"] },
    { id: "subjects", label: "Subject Management", icon: <SubjectIcon /> },
    { id: "documents", label: "Document Repository", icon: <FileIcon /> },
    { id: "settings", label: "Model Settings", icon: <SettingsIcon /> },
    { id: "logs", label: "System Logs", icon: <LogIcon /> },
  ];

  return (
    <div className="admin-page">
      {/* Backdrop for mobile */}
      <div className={`sidebar-backdrop ${mobileOpen ? "visible" : ""}`} onClick={() => setMobileOpen(false)} />

      {/* ===== SIDEBAR ===== */}
      <aside className={`admin-sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="admin-sidebar-brand">
          <GraduationIcon />
          <span>Admin Dashboard</span>
        </div>

        {/* Sidebar Search */}
        <div className="admin-sidebar-search">
          <SearchIcon />
          <input type="text" placeholder="Q Search" />
        </div>

        {/* Sidebar Nav */}
        <nav className="admin-sidebar-nav">
          {navItems.map(item => (
            <div key={item.id}>
              <button
                className={`admin-sidebar-item ${activeNav === item.id ? "active" : ""}`}
                onClick={() => {
                  if ((item as any).sub) {
                    setActiveNav(activeNav === item.id ? "" : item.id);
                  } else {
                    setActiveNav(item.id);
                    setMobileOpen(false);
                  }
                }}
              >
                <span className="admin-sidebar-icon">{item.icon}</span>
                <span className="admin-sidebar-label">{item.label}</span>
                {(item as any).sub && (
                  <span className="admin-sidebar-chevron"><ChevronIcon open={activeNav === item.id} /></span>
                )}
              </button>
              {(item as any).sub && activeNav === item.id && (
                <div className="admin-sidebar-sub">
                  {(item as any).sub.map((sub: string) => (
                    <button
                      key={sub}
                      className={`admin-sidebar-sub-item ${activeNav === item.id ? "active" : ""}`}
                      onClick={() => { setActiveNav(item.id); setMobileOpen(false); }}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button className="admin-chat-btn" onClick={() => navigate("/dashboard")}>
            <ChatIcon /> AI Chat
          </button>
          <button className="admin-sidebar-logout" onClick={handleLogout}>
            <LogoutIcon />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* ===== MAIN AREA ===== */}
      <div className="admin-main">
        {/* Top Bar */}
        <div className="admin-topbar">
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
              <span className="notification-badge">1</span>
            </button>
            <div className="topbar-profile" onClick={() => setUserMenuOpen(!userMenuOpen)}>
              <div className="topbar-avatar">{getInitials(displayName)}</div>
              <div className="topbar-user-info">
                <span className="topbar-user-name">{displayName}</span>
              </div>
              <span style={{ color: "#64748b", fontSize: "12px", marginLeft: "2px" }}>Admin ▾</span>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="admin-content">
          {/* Page Header */}
          <div className="page-header">
            <h1 className="page-title">
              {navItems.find(n => n.id === activeNav)?.label || "Overview"}
            </h1>
          </div>

          {/* Tab Content */}
          {activeNav === "overview" && <OverviewTab stats={stats} />}
          {activeNav === "users" && <UsersTab />}
          {activeNav === "subjects" && <SubjectsTab />}
          {activeNav === "documents" && <DocumentsTab />}
          {activeNav === "settings" && (
            <div className="tab-content">
              <div className="tab-header"><h2>Cài đặt mô hình AI</h2></div>
              <div className="alert-error">Chức năng đang phát triển. API cài đặt mô hình chưa được triển khai.</div>
            </div>
          )}
          {activeNav === "logs" && <LogsTab />}
        </div>
      </div>
    </div>
  );
}
