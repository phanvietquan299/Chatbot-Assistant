import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Admin.css";

const API_BASE = "http://localhost:8000";
const USER_API = `${API_BASE}/users`;
const SUBJECT_API = `${API_BASE}/subjects`;
const DOCUMENT_API = `${API_BASE}/documents`;

function getHeaders() {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// ===== HELPER =====
function getRoleBadge(role: string) {
  switch (role) {
    case "ADMIN": return <span className="badge badge-admin">Admin</span>;
    case "TEACHER": return <span className="badge badge-teacher">Giáo viên</span>;
    case "STUDENT": return <span className="badge badge-student">Sinh viên</span>;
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
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// ===== USERS TAB =====
function UsersTab() {
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<Record<string, unknown> | null>(null);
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

  const openEdit = (user: Record<string, unknown>) => {
    setEditUser(user);
    setForm({
      email: user.email as string,
      full_name: (user.full_name as string) || "",
      phone: (user.phone as string) || "",
      role: user.role as string,
      password: "",
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        email: form.email,
        full_name: form.full_name,
        phone: form.phone,
        role: form.role,
      };
      if (form.password) body.password = form.password;

      const url = editUser
        ? `${USER_API}/manage/${editUser.id}/`
        : `${USER_API}/manage/`;
      const method = editUser ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setShowModal(false);
        fetchUsers();
      } else {
        const data = await res.json();
        const firstErr = Object.values(data)[0];
        setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr));
      }
    } catch { setError("Lỗi kết nối server.") }
    setSaving(false);
  };

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Quản lý người dùng</h2>
        <button className="btn-primary" onClick={openCreate}>+ Thêm người dùng</button>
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
            ) : users.length === 0 ? (
              <tr><td colSpan={7} className="text-center">Chưa có người dùng nào.</td></tr>
            ) : (
              users.map(u => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.full_name || "—"}</td>
                  <td>{u.email}</td>
                  <td>{getRoleBadge(u.role as string)}</td>
                  <td>{u.phone || "—"}</td>
                  <td>{formatDate(u.created_at as string)}</td>
                  <td>
                    <button className="btn-icon" onClick={() => openEdit(u)} title="Sửa">✏️</button>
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
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  required
                  disabled={!!editUser}
                />
              </div>
              <div className="form-group">
                <label>Họ và tên</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Số điện thoại</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                />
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
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required={!editUser}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu"}
                </button>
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
  const [subjects, setSubjects] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editSubject, setEditSubject] = useState<Record<string, unknown> | null>(null);
  const [teachers, setTeachers] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ subject_code: "", subject_name: "", description: "", credits: 3 });
  const [saving, setSaving] = useState(false);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${SUBJECT_API}/`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.results || data);
      }
    } catch { setError("Không thể tải danh sách môn học.") }
    setLoading(false);
  };

  const fetchTeachers = async () => {
    try {
      const res = await fetch(`${USER_API}/manage/?role=TEACHER`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setTeachers(data.results || data);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchSubjects();
    fetchTeachers();
  }, []);

  const openCreate = () => {
    setEditSubject(null);
    setForm({ subject_code: "", subject_name: "", description: "", credits: 3 });
    setShowModal(true);
  };

  const openEdit = (s: Record<string, unknown>) => {
    setEditSubject(s);
    setForm({
      subject_code: s.subject_code as string,
      subject_name: s.subject_name as string,
      description: (s.description as string) || "",
      credits: s.credits as number,
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editSubject
        ? `${SUBJECT_API}/${editSubject.id}/`
        : `${SUBJECT_API}/`;
      const method = editSubject ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setShowModal(false);
        fetchSubjects();
      } else {
        const data = await res.json();
        const firstErr = Object.values(data)[0];
        setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr));
      }
    } catch { setError("Lỗi kết nối server.") }
    setSaving(false);
  };

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Quản lý môn học</h2>
        <button className="btn-primary" onClick={openCreate}>+ Thêm môn học</button>
      </div>

      {error && <div className="alert-error">{error}</div>}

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
            {loading ? (
              <tr><td colSpan={7} className="text-center">Đang tải...</td></tr>
            ) : subjects.length === 0 ? (
              <tr><td colSpan={7} className="text-center">Chưa có môn học nào.</td></tr>
            ) : (
              subjects.map(s => (
                <tr key={s.id}>
                  <td><strong>{s.subject_code}</strong></td>
                  <td>{s.subject_name}</td>
                  <td>{s.credits}</td>
                  <td>{Array.isArray(s.teacher_names) ? (s.teacher_names as string[]).join(", ") || "—" : "—"}</td>
                  <td>{s.student_count ?? 0}</td>
                  <td>{formatDate(s.created_at as string)}</td>
                  <td>
                    <button className="btn-icon" onClick={() => openEdit(s)} title="Sửa">✏️</button>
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
            <h3>{editSubject ? "Sửa môn học" : "Thêm môn học"}</h3>
            <form onSubmit={handleSave}>
              {error && <div className="alert-error">{error}</div>}
              <div className="form-row">
                <div className="form-group">
                  <label>Mã môn học *</label>
                  <input type="text" value={form.subject_code}
                    onChange={e => setForm(p => ({ ...p, subject_code: e.target.value }))}
                    required disabled={!!editSubject} placeholder="VD: CS101" />
                </div>
                <div className="form-group">
                  <label>Số tín chỉ *</label>
                  <input type="number" min="1" max="6" value={form.credits}
                    onChange={e => setForm(p => ({ ...p, credits: parseInt(e.target.value) }))} required />
                </div>
              </div>
              <div className="form-group">
                <label>Tên môn học *</label>
                <input type="text" value={form.subject_name}
                  onChange={e => setForm(p => ({ ...p, subject_name: e.target.value }))}
                  required placeholder="VD: Nhập môn lập trình" />
              </div>
              <div className="form-group">
                <label>Mô tả</label>
                <textarea value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  rows={3} placeholder="Mô tả môn học..." />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Hủy</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu"}
                </button>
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
  const [documents, setDocuments] = useState<Record<string, unknown>[]>([]);
  const [subjects, setSubjects] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [filterSubject, setFilterSubject] = useState<number | "">("");
  const [form, setForm] = useState({
    subject: "",
    title: "",
    description: "",
    file_type: "REFERENCE",
    file: null as File | null,
  });

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const url = filterSubject ? `${DOCUMENT_API}/?subject=${filterSubject}` : `${DOCUMENT_API}/`;
      const res = await fetch(url, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.results || data);
      }
    } catch { setError("Không thể tải danh sách tài liệu.") }
    setLoading(false);
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch(`${SUBJECT_API}/`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setSubjects(data.results || data);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchDocuments(); fetchSubjects(); }, []);
  useEffect(() => { fetchDocuments(); }, [filterSubject]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setForm(p => ({
        ...p,
        file,
        title: p.title || file.name.replace(/\.[^.]+$/, ""),
      }));
    }
  };

  const handleUpload = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!form.file || !form.subject || !form.title) {
      setError("Vui lòng chọn môn học, nhập tiêu đề và chọn file.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const data = new FormData();
      data.append("subject", form.subject);
      data.append("title", form.title);
      if (form.description) data.append("description", form.description);
      data.append("file_type", form.file_type);
      data.append("file", form.file);

      const token = localStorage.getItem("authToken");
      const res = await fetch(`${DOCUMENT_API}/`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: data,
      });

      if (res.ok) {
        setForm({ subject: "", title: "", description: "", file_type: "REFERENCE", file: null });
        fetchDocuments();
      } else {
        const errData = await res.json();
        const firstErr = Object.values(errData)[0];
        setError(Array.isArray(firstErr) ? (firstErr[0] as string) : String(firstErr));
      }
    } catch { setError("Lỗi kết nối server.") }
    setUploading(false);
  };

  return (
    <div className="tab-content">
      <div className="tab-header">
        <h2>Quản lý tài liệu</h2>
        <select
          value={filterSubject}
          onChange={e => setFilterSubject(e.target.value ? parseInt(e.target.value) : "")}
          className="filter-select"
        >
          <option value="">Tất cả môn học</option>
          {subjects.map(s => (
            <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>
          ))}
        </select>
      </div>

      {/* Upload form */}
      <div className="upload-section">
        <h3>Tải lên tài liệu mới</h3>
        <form className="upload-form" onSubmit={handleUpload}>
          {error && <div className="alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>Môn học *</label>
              <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required>
                <option value="">— Chọn môn học —</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.subject_code} — {s.subject_name}</option>
                ))}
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
            <input type="text" value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              required placeholder="VD: Slide Chương 1 - Giới thiệu Python" />
          </div>
          <div className="form-group">
            <label>Mô tả</label>
            <textarea value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              rows={2} placeholder="Mô tả ngắn về tài liệu..." />
          </div>
          <div className="form-group">
            <label>File (PDF, DOCX, TXT) *</label>
            <input type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={handleFileChange}
              required={!form.file}
            />
            {form.file && (
              <span className="file-name">📄 {form.file.name}</span>
            )}
          </div>
          <button type="submit" className="btn-primary" disabled={uploading}>
            {uploading ? "Đang tải lên..." : "Tải lên tài liệu"}
          </button>
        </form>
      </div>

      {/* Document list */}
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
            {loading ? (
              <tr><td colSpan={5} className="text-center">Đang tải...</td></tr>
            ) : documents.length === 0 ? (
              <tr><td colSpan={5} className="text-center">Chưa có tài liệu nào.</td></tr>
            ) : (
              documents.map(d => (
                <tr key={d.id}>
                  <td>
                    <div className="doc-title-cell">
                      <span className="doc-title">{d.title}</span>
                      {d.description && <small className="doc-desc">{d.description}</small>}
                    </div>
                  </td>
                  <td>{typeof d.subject === "object" ? (d.subject as Record<string, unknown>)?.subject_code : ""}</td>
                  <td>{getDocTypeBadge(d.file_type as string)}</td>
                  <td>{typeof d.uploaded_by === "object" ? (d.uploaded_by as Record<string, unknown>)?.full_name || "—" : "—"}</td>
                  <td>{formatDate(d.created_at as string)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ===== CHAT HISTORY TAB =====
function ChatHistoryTab() {
  const [sessions, setSessions] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSession, setActiveSession] = useState<Record<string, unknown> | null>(null);
  const [messages, setMessages] = useState<Record<string, unknown>[]>([]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/chat/sessions/`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.results || data);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { fetchSessions(); }, []);

  const loadMessages = async (sessionId: number) => {
    const s = sessions.find(x => x.id === sessionId);
    setActiveSession(s || null);
    try {
      const res = await fetch(`${API_BASE}/chat/messages/?session=${sessionId}`, { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.results || data);
      }
    } catch { setMessages([]); }
  };

  return (
    <div className="tab-content chat-history-tab">
      <div className="tab-header">
        <h2>Lịch sử trò chuyện</h2>
      </div>
      <div className="chat-history-layout">
        <div className="chat-sessions-list">
          {loading ? (
            <p className="text-center">Đang tải...</p>
          ) : sessions.length === 0 ? (
            <p className="text-center">Chưa có phiên trò chuyện nào.</p>
          ) : (
            sessions.map(s => (
              <div
                key={s.id}
                className={`chat-session-item ${activeSession?.id === s.id ? "active" : ""}`}
                onClick={() => loadMessages(s.id as number)}
              >
                <div className="session-title">{s.title}</div>
                <div className="session-meta">
                  {typeof s.subject === "object" ? (s.subject as Record<string, unknown>)?.subject_code : ""} · {formatDate(s.updated_at as string)}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="chat-messages-panel">
          {activeSession ? (
            <>
              <div className="messages-header">
                <strong>{activeSession.title as string}</strong>
                <span>{messages.length} tin nhắn</span>
              </div>
              <div className="messages-list">
                {messages.map(m => (
                  <div key={m.id} className={`msg-item ${m.sender === "USER" ? "user" : "bot"}`}>
                    <div className="msg-role">{m.sender === "USER" ? "Người dùng" : "Bot"}</div>
                    <div className="msg-content">{m.content as string}</div>
                    <div className="msg-time">{formatDate(m.created_at as string)}</div>
                  </div>
                ))}
                {messages.length === 0 && <p className="text-center">Không có tin nhắn nào.</p>}
              </div>
            </>
          ) : (
            <p className="text-center" style={{ padding: "40px" }}>Chọn một phiên trò chuyện để xem chi tiết.</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== MAIN ADMIN PAGE =====
export default function Admin() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("users");
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const u = JSON.parse(stored);
        if (u.role !== "ADMIN") {
          navigate("/dashboard");
          return;
        }
        setUserRole(u.role);
      } catch {
        navigate("/login");
      }
    } else {
      navigate("/login");
    }
  }, [navigate]);

  const tabs = [
    { id: "users", label: "👥 Người dùng" },
    { id: "subjects", label: "📚 Môn học" },
    { id: "documents", label: "📄 Tài liệu" },
    { id: "chat-history", label: "💬 Lịch sử chat" },
  ];

  return (
    <div className="admin-page">
      <nav className="admin-navbar">
        <div className="admin-nav-brand" onClick={() => navigate("/dashboard")}>
          🤖 EduBot
        </div>
        <div className="admin-nav-tabs">
          {tabs.map(t => (
            <button
              key={t.id}
              className={`admin-nav-tab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button className="admin-nav-back" onClick={() => navigate("/dashboard")}>
          ← Quay lại Dashboard
        </button>
      </nav>

      <main className="admin-main">
        {activeTab === "users" && <UsersTab />}
        {activeTab === "subjects" && <SubjectsTab />}
        {activeTab === "documents" && <DocumentsTab />}
        {activeTab === "chat-history" && <ChatHistoryTab />}
      </main>
    </div>
  );
}
