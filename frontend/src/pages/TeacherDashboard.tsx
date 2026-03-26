import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  FileText,
  LayoutDashboard,
  Menu,
  RefreshCw,
  Users,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import ChatComponent from "../components/ChatComponent";
import "../styles/TeacherDashboard.css";

const API_BASE = "http://localhost:8000";

type TeacherUser = {
  id?: number;
  role?: string;
  email?: string;
  full_name?: string;
};

type SubjectItem = {
  id: number;
  subject_code: string;
  subject_name: string;
  credits: number;
  teachers: number[];
  active_students_count?: number;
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
  description: string | null;
  file: string | null;
  file_type: string;
  created_at: string;
};

type UploadForm = {
  subject: string;
  title: string;
  description: string;
  file_type: string;
  file: File | null;
};

type ManualQuestion = {
  id: number;
  subjectId: number;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correct: "A" | "B" | "C" | "D";
};

type ListResponse<T> = T[] | { results?: T[] };

const parseList = <T,>(data: ListResponse<T>): T[] => (
  Array.isArray(data) ? data : data.results || []
);

const formatDate = (value: string) => (
  value ? new Date(value).toLocaleString("vi-VN") : "—"
);

const statusLabel = (status: string) => {
  if (status === "COMPLETED") return "Hoàn thành";
  if (status === "ACTIVE") return "Đang học";
  if (status === "DROPPED") return "Đã rút";
  return status;
};

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("chat");
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [uploadForm, setUploadForm] = useState<UploadForm>({
    subject: "",
    title: "",
    description: "",
    file_type: "REFERENCE",
    file: null,
  });
  const [manualForm, setManualForm] = useState<Omit<ManualQuestion, "id">>({
    question: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correct: "A",
  });
  const [manualQuestions, setManualQuestions] = useState<ManualQuestion[]>([]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiOutput, setAiOutput] = useState("");

  const token = localStorage.getItem("authToken");
  const userData = useMemo<TeacherUser>(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}") as TeacherUser;
    } catch {
      return {};
    }
  }, []);
  const teacherId = userData.id;
  const userRole = userData.role;

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (userRole !== "TEACHER") {
      navigate("/dashboard");
      return;
    }
    if (!teacherId) {
      setError("Không tìm thấy thông tin giáo viên.");
      setLoading(false);
      return;
    }
    void fetchTeacherData();
  }, [token, teacherId, userRole, navigate]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("teacher_quiz_bank");
      if (!stored) return;
      const parsed = JSON.parse(stored) as ManualQuestion[];
      if (Array.isArray(parsed)) {
        setManualQuestions(parsed);
      }
    } catch {
      setManualQuestions([]);
    }
  }, []);

  const fetchTeacherData = async () => {
    if (!token || !teacherId) return;
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [subjectRes, enrollmentRes, documentRes] = await Promise.all([
        fetch(`${API_BASE}/subjects/manage/`, { headers }),
        fetch(`${API_BASE}/subjects/enrollments/`, { headers }),
        fetch(`${API_BASE}/documents/`, { headers }),
      ]);

      if (!subjectRes.ok || !enrollmentRes.ok || !documentRes.ok) {
        throw new Error("Không tải được dữ liệu teacher.");
      }

      const [subjectData, enrollmentData, documentData] = await Promise.all([
        subjectRes.json() as Promise<ListResponse<SubjectItem>>,
        enrollmentRes.json() as Promise<ListResponse<EnrollmentItem>>,
        documentRes.json() as Promise<ListResponse<DocumentItem>>,
      ]);

      const assignedSubjects = parseList(subjectData).filter((subject) =>
        Array.isArray(subject.teachers) && subject.teachers.includes(teacherId),
      );
      const assignedIds = new Set(assignedSubjects.map((subject) => subject.id));

      setSubjects(assignedSubjects);
      setEnrollments(parseList(enrollmentData).filter((item) => assignedIds.has(item.subject)));
      setDocuments(
        parseList(documentData).filter(
          (item) => item.uploaded_by === teacherId && assignedIds.has(item.subject),
        ),
      );

      if (assignedSubjects.length === 0) {
        setSelectedSubjectId(null);
      } else if (
        selectedSubjectId === null ||
        !assignedSubjects.some((subject) => subject.id === selectedSubjectId)
      ) {
        const firstId = assignedSubjects[0].id;
        setSelectedSubjectId(firstId);
        setUploadForm((prev) => ({ ...prev, subject: String(firstId) }));
      }
    } catch (err) {
      console.error(err);
      setError("Không thể tải dữ liệu. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const subjectMap = useMemo(() => {
    return subjects.reduce<Record<number, SubjectItem>>((acc, subject) => {
      acc[subject.id] = subject;
      return acc;
    }, {});
  }, [subjects]);

  const scopedEnrollments = useMemo(() => {
    if (!selectedSubjectId) return enrollments;
    return enrollments.filter((item) => item.subject === selectedSubjectId);
  }, [enrollments, selectedSubjectId]);

  const stats = useMemo(() => {
    const uniqueStudents = new Set(enrollments.map((item) => item.student));
    const graded = enrollments.filter((item) => item.grade !== null);
    const avgGrade = graded.length
      ? graded.reduce((sum, item) => sum + Number(item.grade), 0) / graded.length
      : 0;
    return {
      courses: subjects.length,
      students: uniqueStudents.size,
      docs: documents.length,
      avgGrade,
    };
  }, [subjects, enrollments, documents]);

  const teacherNav = [
    { id: "chat", label: "Chat Test", icon: <CheckSquare size={18} /> },
    { id: "classes", label: "Courses", icon: <BookOpen size={18} /> },
    { id: "docs", label: "Documents", icon: <FileText size={18} /> },
    { id: "quiz", label: "Quiz", icon: <LayoutDashboard size={18} /> },
    { id: "results", label: "Results", icon: <Users size={18} /> },
    { id: "stats", label: "Score Stats", icon: <BarChart3 size={18} /> },
  ];

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleUpload = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!uploadForm.subject || !uploadForm.title.trim() || !uploadForm.file) {
      setError("Vui lòng chọn môn học, nhập tiêu đề và chọn file.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("subject", uploadForm.subject);
      formData.append("title", uploadForm.title.trim());
      formData.append("description", uploadForm.description.trim());
      formData.append("file_type", uploadForm.file_type);
      formData.append("file", uploadForm.file);

      const response = await fetch(`${API_BASE}/documents/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!response.ok) {
        const data = await response.json();
        const first = Object.values(data)[0];
        throw new Error(Array.isArray(first) ? String(first[0]) : String(first));
      }

      setUploadForm({
        subject: selectedSubjectId ? String(selectedSubjectId) : "",
        title: "",
        description: "",
        file_type: "REFERENCE",
        file: null,
      });
      await fetchTeacherData();
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Upload thất bại.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDocument = async (documentId: number) => {
    if (!token) return;
    if (!window.confirm("Bạn có chắc muốn xóa tài liệu này?")) return;
    setDeletingId(documentId);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/documents/${documentId}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        throw new Error("Không thể xóa tài liệu.");
      }
      setDocuments((prev) => prev.filter((item) => item.id !== documentId));
    } catch (err) {
      console.error(err);
      setError("Xóa tài liệu thất bại.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateManualQuestion = (event: FormEvent) => {
    event.preventDefault();
    if (!manualForm.question.trim()) return;
    const next: ManualQuestion = {
      id: Date.now(),
      subjectId: selectedSubjectId || 0,
      ...manualForm,
    };
    setManualQuestions((prev) => {
      const updated = [next, ...prev];
      localStorage.setItem("teacher_quiz_bank", JSON.stringify(updated));
      return updated;
    });
    setManualForm({
      question: "",
      optionA: "",
      optionB: "",
      optionC: "",
      optionD: "",
      correct: "A",
    });
  };

  const handleGenerateQuiz = async () => {
    if (!token || !aiPrompt.trim()) return;
    const subjectCode =
      subjects.find((subject) => subject.id === selectedSubjectId)?.subject_code ||
      subjects[0]?.subject_code ||
      "CS101";

    setAiGenerating(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/chat/handle-flow/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject_code: subjectCode,
          message: `Tạo 3 câu hỏi trắc nghiệm từ nội dung sau: ${aiPrompt}`,
        }),
      });
      if (!response.ok) {
        throw new Error("Không generate quiz được.");
      }
      const data = (await response.json()) as { reply?: unknown };
      const reply = data.reply;
      if (typeof reply === "string") {
        setAiOutput(reply);
      } else if (reply && typeof reply === "object" && "content" in reply) {
        setAiOutput(String((reply as { content?: unknown }).content || ""));
      } else {
        setAiOutput(JSON.stringify(reply));
      }
    } catch (err) {
      console.error(err);
      setError("Generate quiz bằng AI thất bại.");
    } finally {
      setAiGenerating(false);
    }
  };

  if (!token || userRole !== "TEACHER") return null;

  const renderClassesTab = () => (
    <div className="content-inner">
      <div className="ui-card">
        <h3 className="card-title">Danh sách course được phân công</h3>
        {subjects.length === 0 ? (
          <p>Bạn chưa được phân công course nào.</p>
        ) : (
          <div className="teacher-chip-list">
            {subjects.map((subject) => (
              <button
                key={subject.id}
                className={`teacher-chip ${selectedSubjectId === subject.id ? "active" : ""}`}
                onClick={() => {
                  setSelectedSubjectId(subject.id);
                  setUploadForm((prev) => ({ ...prev, subject: String(subject.id) }));
                }}
              >
                {subject.subject_code} - {subject.subject_name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="ui-card">
        <h3 className="card-title">Danh sách sinh viên trong course</h3>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Course</th>
              <th>Trạng thái</th>
              <th>Điểm</th>
            </tr>
          </thead>
          <tbody>
            {scopedEnrollments.length === 0 ? (
              <tr><td colSpan={4}>Chưa có sinh viên trong course này.</td></tr>
            ) : (
              scopedEnrollments.map((item) => (
                <tr key={item.id}>
                  <td>{item.student}</td>
                  <td>{subjectMap[item.subject]?.subject_code || item.subject}</td>
                  <td>{statusLabel(item.status)}</td>
                  <td>{item.grade ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderDocumentsTab = () => (
    <div className="content-inner">
      <div className="ui-card">
        <h3 className="card-title">Upload tài liệu (PDF, DOCX, TXT)</h3>
        <form className="teacher-form" onSubmit={handleUpload}>
          <select
            value={uploadForm.subject}
            onChange={(e) => setUploadForm((prev) => ({ ...prev, subject: e.target.value }))}
          >
            <option value="">Chọn course</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.subject_code} - {subject.subject_name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Tiêu đề tài liệu"
            value={uploadForm.title}
            onChange={(e) => setUploadForm((prev) => ({ ...prev, title: e.target.value }))}
          />
          <textarea
            placeholder="Mô tả"
            value={uploadForm.description}
            onChange={(e) => setUploadForm((prev) => ({ ...prev, description: e.target.value }))}
          />
          <select
            value={uploadForm.file_type}
            onChange={(e) => setUploadForm((prev) => ({ ...prev, file_type: e.target.value }))}
          >
            <option value="LECTURE">Lecture</option>
            <option value="ASSIGNMENT">Assignment</option>
            <option value="EXAM">Exam</option>
            <option value="REFERENCE">Reference</option>
            <option value="OTHER">Other</option>
          </select>
          <input
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={(e) =>
              setUploadForm((prev) => ({ ...prev, file: e.target.files?.[0] || null }))
            }
          />
          <button type="submit" disabled={uploading}>
            {uploading ? "Đang upload..." : "Upload và trigger ingestion"}
          </button>
        </form>
      </div>

      <div className="ui-card">
        <h3 className="card-title">Danh sách tài liệu đã upload</h3>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Tiêu đề</th>
              <th>Course</th>
              <th>Loại</th>
              <th>Ngày upload</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr><td colSpan={5}>Chưa có tài liệu nào.</td></tr>
            ) : (
              documents.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.title}</td>
                  <td>{subjectMap[doc.subject]?.subject_code || doc.subject}</td>
                  <td>{doc.file_type}</td>
                  <td>{formatDate(doc.created_at)}</td>
                  <td>
                    <button
                      className="danger-btn"
                      disabled={deletingId === doc.id}
                      onClick={() => void handleDeleteDocument(doc.id)}
                    >
                      {deletingId === doc.id ? "Đang xóa..." : "Xóa"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderQuizTab = () => (
    <div className="content-inner">
      <div className="ui-card">
        <h3 className="card-title">Tạo câu hỏi trắc nghiệm thủ công</h3>
        <form className="teacher-form" onSubmit={handleCreateManualQuestion}>
          <textarea
            placeholder="Nội dung câu hỏi"
            value={manualForm.question}
            onChange={(e) => setManualForm((prev) => ({ ...prev, question: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Đáp án A"
            value={manualForm.optionA}
            onChange={(e) => setManualForm((prev) => ({ ...prev, optionA: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Đáp án B"
            value={manualForm.optionB}
            onChange={(e) => setManualForm((prev) => ({ ...prev, optionB: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Đáp án C"
            value={manualForm.optionC}
            onChange={(e) => setManualForm((prev) => ({ ...prev, optionC: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Đáp án D"
            value={manualForm.optionD}
            onChange={(e) => setManualForm((prev) => ({ ...prev, optionD: e.target.value }))}
          />
          <select
            value={manualForm.correct}
            onChange={(e) =>
              setManualForm((prev) => ({ ...prev, correct: e.target.value as "A" | "B" | "C" | "D" }))
            }
          >
            <option value="A">Đáp án đúng: A</option>
            <option value="B">Đáp án đúng: B</option>
            <option value="C">Đáp án đúng: C</option>
            <option value="D">Đáp án đúng: D</option>
          </select>
          <button type="submit">Thêm câu hỏi</button>
        </form>
      </div>

      <div className="ui-card">
        <h3 className="card-title">Generate quiz bằng AI</h3>
        <div className="teacher-form">
          <textarea
            placeholder="Nhập chủ đề hoặc đoạn tài liệu để AI tạo quiz"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          <button onClick={() => void handleGenerateQuiz()} disabled={aiGenerating}>
            {aiGenerating ? "Đang generate..." : "Generate bằng AI"}
          </button>
          {aiOutput ? <pre className="teacher-pre">{aiOutput}</pre> : null}
          <small>Backend hiện chưa có API lưu quiz, phần này đang ở chế độ draft trên UI.</small>
        </div>
      </div>

      <div className="ui-card">
        <h3 className="card-title">Câu hỏi đã tạo (tạm thời trên UI)</h3>
        {manualQuestions.length === 0 ? (
          <p>Chưa có câu hỏi nào.</p>
        ) : (
          <ol className="teacher-question-list">
            {manualQuestions.map((item) => (
              <li key={item.id}>
                <strong>{item.question}</strong>
                <div>A. {item.optionA}</div>
                <div>B. {item.optionB}</div>
                <div>C. {item.optionC}</div>
                <div>D. {item.optionD}</div>
                <div>Đáp án đúng: {item.correct}</div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );

  const renderResultsTab = () => (
    <div className="content-inner">
      <div className="ui-card">
        <h3 className="card-title">Kết quả làm bài của sinh viên</h3>
        <table className="custom-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Course</th>
              <th>Trạng thái</th>
              <th>Điểm</th>
              <th>Ngày ghi nhận</th>
            </tr>
          </thead>
          <tbody>
            {enrollments.length === 0 ? (
              <tr><td colSpan={5}>Chưa có dữ liệu kết quả.</td></tr>
            ) : (
              enrollments.map((item) => (
                <tr key={item.id}>
                  <td>{item.student}</td>
                  <td>{subjectMap[item.subject]?.subject_code || item.subject}</td>
                  <td>{statusLabel(item.status)}</td>
                  <td>{item.grade ?? "—"}</td>
                  <td>{formatDate(item.enrolled_date)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderStatsTab = () => (
    <div className="content-inner">
      <div className="progress-grid">
        <div className="score-card">
          <div className="score-info">
            <h4>{stats.courses}</h4>
            <p>Course đang dạy</p>
          </div>
        </div>
        <div className="score-card">
          <div className="score-info">
            <h4>{stats.students}</h4>
            <p>Sinh viên theo dõi</p>
          </div>
        </div>
        <div className="score-card">
          <div className="score-info">
            <h4>{stats.docs}</h4>
            <p>Tài liệu đã upload</p>
          </div>
        </div>
        <div className="score-card">
          <div className="score-info">
            <h4>{stats.avgGrade.toFixed(2)}</h4>
            <p>Điểm trung bình</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`dashboard-container ${sidebarHidden ? "sidebar-hidden" : ""}`}>
      {!sidebarHidden && (
        <Sidebar
          navItems={teacherNav}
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
          <button className="teacher-toolbar-btn" onClick={() => void fetchTeacherData()}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error ? <div className="teacher-error">{error}</div> : null}
        {loading ? (
          <div className="content-inner"><p>Đang tải dữ liệu...</p></div>
        ) : (
          <div className="dashboard-content">
            {activeTab === "chat" && <ChatComponent token={token} />}
            {activeTab === "classes" && renderClassesTab()}
            {activeTab === "docs" && renderDocumentsTab()}
            {activeTab === "quiz" && renderQuizTab()}
            {activeTab === "results" && renderResultsTab()}
            {activeTab === "stats" && renderStatsTab()}
          </div>
        )}
      </main>
    </div>
  );
}
