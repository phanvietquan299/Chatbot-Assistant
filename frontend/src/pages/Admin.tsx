import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Brain,
  FileText,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import "../styles/TeacherDashboard.css";

const API_BASE = "http://localhost:8000";

type ListResponse<T> = T[] | { results?: T[] };

type UserItem = {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: "ADMIN" | "TEACHER" | "STUDENT";
  is_active: boolean;
};

type SubjectItem = {
  id: number;
  subject_code: string;
  subject_name: string;
  description: string;
  credits: number;
  teachers: number[];
};

type EnrollmentItem = {
  id: number;
  subject: number;
  student: number;
  status: string;
  grade: number | null;
  enrolled_date: string;
};

type DocumentItem = {
  id: number;
  subject: number;
  uploaded_by: number | null;
  title: string;
  file_type: string;
  created_at: string;
};

type AiConfig = {
  provider: "GPT" | "Gemini" | "Local";
  model_name: string;
  embedding_model: string;
  chunk_size: number;
  top_k: number;
};

const parseList = <T,>(value: ListResponse<T>): T[] =>
  Array.isArray(value) ? value : value.results || [];

const defaultAiConfig: AiConfig = {
  provider: "GPT",
  model_name: "gpt-5.4-mini",
  embedding_model: "text-embedding-3-small",
  chunk_size: 500,
  top_k: 3,
};

export default function Admin() {
  const navigate = useNavigate();
  const token = localStorage.getItem("authToken");
  const userData = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}") as { role?: string; full_name?: string };
    } catch {
      return {};
    }
  }, []);
  const userRole = userData.role;

  const [activeTab, setActiveTab] = useState("users");
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [users, setUsers] = useState<UserItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [logs, setLogs] = useState<Record<string, unknown>[]>([]);
  const [logsError, setLogsError] = useState("");

  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userForm, setUserForm] = useState({
    email: "",
    full_name: "",
    phone: "",
    role: "STUDENT" as "TEACHER" | "STUDENT",
    password: "",
    is_active: true,
  });

  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [subjectForm, setSubjectForm] = useState({
    subject_code: "",
    subject_name: "",
    description: "",
    credits: 3,
    teachers: [] as number[],
  });

  const [enrollmentForm, setEnrollmentForm] = useState({
    subject: "",
    student: "",
    status: "ACTIVE",
  });

  const [importFile, setImportFile] = useState<File | null>(null);
  const [aiConfig, setAiConfig] = useState<AiConfig>(defaultAiConfig);
  const [savingAi, setSavingAi] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (userRole !== "ADMIN") {
      navigate("/dashboard");
      return;
    }
    const storedConfig = localStorage.getItem("admin_ai_config");
    if (storedConfig) {
      try {
        setAiConfig({ ...defaultAiConfig, ...JSON.parse(storedConfig) });
      } catch {
        setAiConfig(defaultAiConfig);
      }
    }
    void fetchAdminData();
  }, [token, userRole, navigate]);

  useEffect(() => {
    if (activeTab !== "logs" || !token) return;
    void fetchLogs();
  }, [activeTab, token]);

  const headers = useMemo(
    () => ({
      Authorization: `Bearer ${token || ""}`,
      "Content-Type": "application/json",
    }),
    [token],
  );

  const fetchAdminData = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const authHeaders = { Authorization: `Bearer ${token}` };
      const [usersRes, subjectsRes, enrollmentsRes, documentsRes] = await Promise.all([
        fetch(`${API_BASE}/users/manage/`, { headers: authHeaders }),
        fetch(`${API_BASE}/subjects/manage/`, { headers: authHeaders }),
        fetch(`${API_BASE}/subjects/enrollments/`, { headers: authHeaders }),
        fetch(`${API_BASE}/documents/`, { headers: authHeaders }),
      ]);

      if (!usersRes.ok || !subjectsRes.ok || !enrollmentsRes.ok || !documentsRes.ok) {
        throw new Error("Không tải được dữ liệu admin.");
      }

      const [usersData, subjectsData, enrollmentsData, documentsData] = await Promise.all([
        usersRes.json() as Promise<ListResponse<UserItem>>,
        subjectsRes.json() as Promise<ListResponse<SubjectItem>>,
        enrollmentsRes.json() as Promise<ListResponse<EnrollmentItem>>,
        documentsRes.json() as Promise<ListResponse<DocumentItem>>,
      ]);

      setUsers(parseList(usersData));
      setSubjects(parseList(subjectsData));
      setEnrollments(parseList(enrollmentsData));
      setDocuments(parseList(documentsData));
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu hệ thống.");
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    if (!token) return;
    setLogsError("");
    try {
      const response = await fetch(`${API_BASE}/activity-logs/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error("Logs API chưa khả dụng.");
      }
      const data = (await response.json()) as ListResponse<Record<string, unknown>>;
      setLogs(parseList(data));
    } catch (err) {
      console.error(err);
      setLogs([]);
      setLogsError("Backend chưa expose endpoint logs/usage. UI đã sẵn sàng.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const resetUserForm = () => {
    setEditingUserId(null);
    setUserForm({
      email: "",
      full_name: "",
      phone: "",
      role: "STUDENT",
      password: "",
      is_active: true,
    });
  };

  const handleSaveUser = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setError("");
    try {
      const payload: Record<string, unknown> = {
        email: userForm.email.trim(),
        full_name: userForm.full_name.trim(),
        phone: userForm.phone.trim(),
        role: userForm.role,
        is_active: userForm.is_active,
      };
      if (userForm.password.trim()) {
        payload.password = userForm.password.trim();
      }

      const url = editingUserId
        ? `${API_BASE}/users/manage/${editingUserId}/`
        : `${API_BASE}/users/manage/`;
      const method = editingUserId ? "PATCH" : "POST";
      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json();
        const first = Object.values(data)[0];
        throw new Error(Array.isArray(first) ? String(first[0]) : String(first));
      }
      resetUserForm();
      await fetchAdminData();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lưu user thất bại.");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!token) return;
    if (!window.confirm("Xóa user này?")) return;
    try {
      const response = await fetch(`${API_BASE}/users/manage/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setUsers((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Xóa user thất bại.");
    }
  };

  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectForm({
      subject_code: "",
      subject_name: "",
      description: "",
      credits: 3,
      teachers: [],
    });
  };

  const handleSaveSubject = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    try {
      const payload = {
        subject_code: subjectForm.subject_code.trim(),
        subject_name: subjectForm.subject_name.trim(),
        description: subjectForm.description.trim(),
        credits: Number(subjectForm.credits),
        teachers: subjectForm.teachers,
      };
      const url = editingSubjectId
        ? `${API_BASE}/subjects/manage/${editingSubjectId}/`
        : `${API_BASE}/subjects/manage/`;
      const method = editingSubjectId ? "PATCH" : "POST";
      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json();
        const first = Object.values(data)[0];
        throw new Error(Array.isArray(first) ? String(first[0]) : String(first));
      }
      resetSubjectForm();
      await fetchAdminData();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Lưu course thất bại.");
    }
  };

  const handleDeleteSubject = async (id: number) => {
    if (!token) return;
    if (!window.confirm("Xóa course này?")) return;
    try {
      const response = await fetch(`${API_BASE}/subjects/manage/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      await fetchAdminData();
    } catch {
      setError("Xóa course thất bại.");
    }
  };

  const handleCreateEnrollment = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!enrollmentForm.subject || !enrollmentForm.student) return;
    try {
      const response = await fetch(`${API_BASE}/subjects/enrollments/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          subject: Number(enrollmentForm.subject),
          student: Number(enrollmentForm.student),
          status: enrollmentForm.status,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        const first = Object.values(data)[0];
        throw new Error(Array.isArray(first) ? String(first[0]) : String(first));
      }
      setEnrollmentForm({ subject: "", student: "", status: "ACTIVE" });
      await fetchAdminData();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Gán student vào course thất bại.");
    }
  };

  const handleDeleteEnrollment = async (id: number) => {
    if (!token) return;
    if (!window.confirm("Xóa enrollment này?")) return;
    try {
      const response = await fetch(`${API_BASE}/subjects/enrollments/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setEnrollments((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Xóa enrollment thất bại.");
    }
  };

  const handleDeleteDocument = async (id: number) => {
    if (!token) return;
    if (!window.confirm("Xóa tài liệu này?")) return;
    try {
      const response = await fetch(`${API_BASE}/documents/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setDocuments((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Xóa tài liệu thất bại.");
    }
  };

  const handleImportExcel = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !importFile) return;
    try {
      const form = new FormData();
      form.append("file", importFile);
      const response = await fetch(`${API_BASE}/subjects/manage/import-excel/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!response.ok) {
        const data = await response.json();
        const first = Object.values(data)[0];
        throw new Error(Array.isArray(first) ? String(first[0]) : String(first));
      }
      setImportFile(null);
      await fetchAdminData();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Import Excel thất bại.");
    }
  };

  const saveAiConfig = (event: FormEvent) => {
    event.preventDefault();
    setSavingAi(true);
    localStorage.setItem("admin_ai_config", JSON.stringify(aiConfig));
    setTimeout(() => setSavingAi(false), 300);
  };

  const teacherUsers = users.filter((item) => item.role === "TEACHER");
  const studentUsers = users.filter((item) => item.role === "STUDENT");
  const subjectMap = useMemo(
    () =>
      subjects.reduce<Record<number, SubjectItem>>((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {}),
    [subjects],
  );
  const userMap = useMemo(
    () =>
      users.reduce<Record<number, UserItem>>((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {}),
    [users],
  );

  const adminNav = [
    { id: "users", label: "User & Role", icon: <Users size={18} /> },
    { id: "courses", label: "Course Mgmt", icon: <BookOpen size={18} /> },
    { id: "enrollments", label: "Assignments", icon: <ShieldCheck size={18} /> },
    { id: "documents", label: "Documents", icon: <FileText size={18} /> },
    { id: "ai", label: "AI Config", icon: <Brain size={18} /> },
    { id: "logs", label: "Logs & Usage", icon: <Settings size={18} /> },
  ];

  if (!token || userRole !== "ADMIN") return null;

  return (
    <div className={`dashboard-container ${sidebarHidden ? "sidebar-hidden" : ""}`}>
      {!sidebarHidden && (
        <Sidebar
          navItems={adminNav}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          userData={userData}
          onLogout={handleLogout}
        />
      )}

      <main className="dashboard-main">
        <div className="teacher-toolbar">
          <button
            className="teacher-toolbar-btn"
            onClick={() => setSidebarHidden((prev) => !prev)}
          >
            <Menu size={16} />
            {sidebarHidden ? "Hiện sidebar" : "Ẩn sidebar"}
          </button>
          <button className="teacher-toolbar-btn" onClick={() => void fetchAdminData()}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error ? <div className="teacher-error">{error}</div> : null}
        {loading ? (
          <div className="content-inner"><p>Đang tải dữ liệu...</p></div>
        ) : (
          <div className="dashboard-content">
            {activeTab === "users" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Import user từ file Excel</h3>
                  <form className="teacher-form" onSubmit={handleImportExcel}>
                    <input
                      type="file"
                      accept=".xlsx"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    />
                    <button type="submit" disabled={!importFile}>Import Excel</button>
                  </form>
                </div>

                <div className="ui-card">
                  <h3 className="card-title">
                    {editingUserId ? "Sửa user" : "Tạo Teacher/Student"}
                  </h3>
                  <form className="teacher-form" onSubmit={handleSaveUser}>
                    <input
                      type="email"
                      placeholder="Email"
                      value={userForm.email}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, email: e.target.value }))}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Họ tên"
                      value={userForm.full_name}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, full_name: e.target.value }))}
                    />
                    <input
                      type="text"
                      placeholder="Số điện thoại"
                      value={userForm.phone}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, phone: e.target.value }))}
                    />
                    <select
                      value={userForm.role}
                      onChange={(e) =>
                        setUserForm((prev) => ({
                          ...prev,
                          role: e.target.value as "TEACHER" | "STUDENT",
                        }))
                      }
                    >
                      <option value="TEACHER">TEACHER</option>
                      <option value="STUDENT">STUDENT</option>
                    </select>
                    <input
                      type="password"
                      placeholder={editingUserId ? "Đổi mật khẩu (tùy chọn)" : "Mật khẩu"}
                      value={userForm.password}
                      onChange={(e) => setUserForm((prev) => ({ ...prev, password: e.target.value }))}
                      required={!editingUserId}
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={userForm.is_active}
                        onChange={(e) => setUserForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                      />
                      Active
                    </label>
                    <button type="submit">{editingUserId ? "Cập nhật user" : "Tạo user"}</button>
                    {editingUserId && (
                      <button type="button" onClick={resetUserForm}>Huỷ edit</button>
                    )}
                  </form>
                </div>

                <div className="ui-card">
                  <h3 className="card-title">Danh sách user và phân quyền</h3>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Email</th>
                        <th>Tên</th>
                        <th>Role</th>
                        <th>Active</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.filter((item) => item.role !== "ADMIN").map((item) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td>{item.email}</td>
                          <td>{item.full_name || "—"}</td>
                          <td>{item.role}</td>
                          <td>{item.is_active ? "Yes" : "No"}</td>
                          <td>
                            <button
                              onClick={() => {
                                setEditingUserId(item.id);
                                setUserForm({
                                  email: item.email,
                                  full_name: item.full_name || "",
                                  phone: item.phone || "",
                                  role: item.role === "TEACHER" ? "TEACHER" : "STUDENT",
                                  password: "",
                                  is_active: item.is_active,
                                });
                              }}
                            >
                              Sửa
                            </button>
                            <button className="danger-btn" onClick={() => void handleDeleteUser(item.id)}>
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "courses" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">{editingSubjectId ? "Sửa course" : "Tạo course"}</h3>
                  <form className="teacher-form" onSubmit={handleSaveSubject}>
                    <input
                      type="text"
                      placeholder="Mã môn học"
                      value={subjectForm.subject_code}
                      onChange={(e) => setSubjectForm((prev) => ({ ...prev, subject_code: e.target.value }))}
                      required
                    />
                    <input
                      type="text"
                      placeholder="Tên môn học"
                      value={subjectForm.subject_name}
                      onChange={(e) => setSubjectForm((prev) => ({ ...prev, subject_name: e.target.value }))}
                      required
                    />
                    <textarea
                      placeholder="Mô tả"
                      value={subjectForm.description}
                      onChange={(e) => setSubjectForm((prev) => ({ ...prev, description: e.target.value }))}
                    />
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={subjectForm.credits}
                      onChange={(e) =>
                        setSubjectForm((prev) => ({ ...prev, credits: Number(e.target.value) }))
                      }
                    />
                    <select
                      multiple
                      value={subjectForm.teachers.map(String)}
                      onChange={(e) => {
                        const selected = Array.from(e.target.selectedOptions).map((opt) => Number(opt.value));
                        setSubjectForm((prev) => ({ ...prev, teachers: selected }));
                      }}
                    >
                      {teacherUsers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.full_name || teacher.email}
                        </option>
                      ))}
                    </select>
                    <button type="submit">{editingSubjectId ? "Cập nhật course" : "Tạo course"}</button>
                    {editingSubjectId && <button type="button" onClick={resetSubjectForm}>Huỷ edit</button>}
                  </form>
                </div>

                <div className="ui-card">
                  <h3 className="card-title">Danh sách course</h3>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Mã</th>
                        <th>Tên</th>
                        <th>Credits</th>
                        <th>Teacher</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map((item) => (
                        <tr key={item.id}>
                          <td>{item.subject_code}</td>
                          <td>{item.subject_name}</td>
                          <td>{item.credits}</td>
                          <td>
                            {item.teachers.map((teacherId) => userMap[teacherId]?.full_name || teacherId).join(", ")}
                          </td>
                          <td>
                            <button
                              onClick={() => {
                                setEditingSubjectId(item.id);
                                setSubjectForm({
                                  subject_code: item.subject_code,
                                  subject_name: item.subject_name,
                                  description: item.description || "",
                                  credits: item.credits,
                                  teachers: item.teachers || [],
                                });
                              }}
                            >
                              Sửa
                            </button>
                            <button className="danger-btn" onClick={() => void handleDeleteSubject(item.id)}>
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "enrollments" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Gán Student vào course</h3>
                  <form className="teacher-form" onSubmit={handleCreateEnrollment}>
                    <select
                      value={enrollmentForm.subject}
                      onChange={(e) => setEnrollmentForm((prev) => ({ ...prev, subject: e.target.value }))}
                      required
                    >
                      <option value="">Chọn course</option>
                      {subjects.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.subject_code} - {item.subject_name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={enrollmentForm.student}
                      onChange={(e) => setEnrollmentForm((prev) => ({ ...prev, student: e.target.value }))}
                      required
                    >
                      <option value="">Chọn student</option>
                      {studentUsers.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.full_name || item.email}
                        </option>
                      ))}
                    </select>
                    <select
                      value={enrollmentForm.status}
                      onChange={(e) => setEnrollmentForm((prev) => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="DROPPED">DROPPED</option>
                    </select>
                    <button type="submit">Gán enrollment</button>
                  </form>
                </div>

                <div className="ui-card">
                  <h3 className="card-title">Danh sách enrollment</h3>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Course</th>
                        <th>Student</th>
                        <th>Status</th>
                        <th>Grade</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrollments.map((item) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td>{subjectMap[item.subject]?.subject_code || item.subject}</td>
                          <td>{userMap[item.student]?.full_name || item.student}</td>
                          <td>{item.status}</td>
                          <td>{item.grade ?? "—"}</td>
                          <td>
                            <button className="danger-btn" onClick={() => void handleDeleteEnrollment(item.id)}>
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "documents" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Toàn bộ tài liệu hệ thống</h3>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Tiêu đề</th>
                        <th>Course</th>
                        <th>Uploader</th>
                        <th>Loại</th>
                        <th>Ngày</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {documents.map((item) => (
                        <tr key={item.id}>
                          <td>{item.title}</td>
                          <td>{subjectMap[item.subject]?.subject_code || item.subject}</td>
                          <td>{item.uploaded_by ? userMap[item.uploaded_by]?.full_name || item.uploaded_by : "—"}</td>
                          <td>{item.file_type}</td>
                          <td>{new Date(item.created_at).toLocaleString("vi-VN")}</td>
                          <td>
                            <button className="danger-btn" onClick={() => void handleDeleteDocument(item.id)}>
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "ai" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Cấu hình hệ thống AI</h3>
                  <form className="teacher-form" onSubmit={saveAiConfig}>
                    <select
                      value={aiConfig.provider}
                      onChange={(e) =>
                        setAiConfig((prev) => ({
                          ...prev,
                          provider: e.target.value as "GPT" | "Gemini" | "Local",
                        }))
                      }
                    >
                      <option value="GPT">GPT</option>
                      <option value="Gemini">Gemini</option>
                      <option value="Local">Local</option>
                    </select>
                    <input
                      type="text"
                      value={aiConfig.model_name}
                      onChange={(e) => setAiConfig((prev) => ({ ...prev, model_name: e.target.value }))}
                      placeholder="Model name"
                    />
                    <input
                      type="text"
                      value={aiConfig.embedding_model}
                      onChange={(e) => setAiConfig((prev) => ({ ...prev, embedding_model: e.target.value }))}
                      placeholder="Embedding model"
                    />
                    <input
                      type="number"
                      value={aiConfig.chunk_size}
                      onChange={(e) => setAiConfig((prev) => ({ ...prev, chunk_size: Number(e.target.value) }))}
                      placeholder="Chunk size"
                    />
                    <input
                      type="number"
                      value={aiConfig.top_k}
                      onChange={(e) => setAiConfig((prev) => ({ ...prev, top_k: Number(e.target.value) }))}
                      placeholder="Top-k"
                    />
                    <button type="submit">{savingAi ? "Đang lưu..." : "Lưu cấu hình"}</button>
                    <small>Backend config API chưa có, đang lưu tạm ở localStorage.</small>
                  </form>
                </div>
              </div>
            )}

            {activeTab === "logs" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Logs và usage hệ thống</h3>
                  {logsError ? <p>{logsError}</p> : null}
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Record</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr><td>Chưa có logs từ backend.</td></tr>
                      ) : (
                        logs.map((item, index) => (
                          <tr key={index}>
                            <td><pre className="teacher-pre">{JSON.stringify(item, null, 2)}</pre></td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
