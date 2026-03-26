import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, History, Menu, MessageSquare, RefreshCw, Trophy } from "lucide-react";
import Sidebar from "../components/Sidebar";
import ChatComponent from "../components/ChatComponent";
import "../styles/TeacherDashboard.css";

const API_BASE = "http://localhost:8000";

type ListResponse<T> = T[] | { results?: T[] };

type SubjectItem = {
  id: number;
  subject_code: string;
  subject_name: string;
};

type SessionItem = {
  id: number;
  title: string;
  subject: number;
  updated_at: string;
};

type MessageItem = {
  id: number;
  sender: "USER" | "BOT";
  content: unknown;
  metadata?: Record<string, unknown>;
  created_at: string;
};

type QuizQuestion = {
  id: number;
  subjectId: number;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correct: "A" | "B" | "C" | "D";
};

type QuizAttempt = {
  id: number;
  subjectId: number;
  score: number;
  total: number;
  created_at: string;
};

const parseList = <T,>(value: ListResponse<T>): T[] =>
  Array.isArray(value) ? value : value.results || [];

const formatMessageContent = (content: unknown) => {
  if (typeof content === "string") return content;
  if (content && typeof content === "object" && "content" in content) {
    const value = (content as { content?: unknown }).content;
    return typeof value === "string" ? value : JSON.stringify(content);
  }
  return JSON.stringify(content);
};

const fallbackQuiz = (subjectId: number): QuizQuestion[] => [
  {
    id: 1,
    subjectId,
    question: "HTTP status code nào đại diện cho thành công?",
    optionA: "200",
    optionB: "404",
    optionC: "500",
    optionD: "301",
    correct: "A",
  },
  {
    id: 2,
    subjectId,
    question: "Trong Python, kiểu dữ liệu list là gì?",
    optionA: "Immutable",
    optionB: "Mutable",
    optionC: "Không index được",
    optionD: "Chỉ chứa số",
    correct: "B",
  },
];

export default function StudentDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("authToken");
  const userData = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}") as { id?: number; role?: string; full_name?: string; email?: string };
    } catch {
      return {};
    }
  }, []);
  const userRole = userData.role;
  const studentId = userData.id || 0;

  const [activeTab, setActiveTab] = useState("chat");
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [historyMessages, setHistoryMessages] = useState<MessageItem[]>([]);

  const [selectedQuizSubjectId, setSelectedQuizSubjectId] = useState<number>(0);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, "A" | "B" | "C" | "D">>({});
  const [quizResult, setQuizResult] = useState<{ score: number; total: number } | null>(null);
  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>([]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    if (userRole !== "STUDENT") {
      navigate("/dashboard");
      return;
    }
    void bootstrapStudent();
  }, [token, userRole, navigate]);

  useEffect(() => {
    const storedHistory = localStorage.getItem(`student_quiz_history_${studentId}`);
    if (!storedHistory) return;
    try {
      const parsed = JSON.parse(storedHistory) as QuizAttempt[];
      if (Array.isArray(parsed)) setQuizHistory(parsed);
    } catch {
      setQuizHistory([]);
    }
  }, [studentId]);

  useEffect(() => {
    const raw = localStorage.getItem("teacher_quiz_bank");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as QuizQuestion[];
      if (Array.isArray(parsed)) setQuizQuestions(parsed);
    } catch {
      setQuizQuestions([]);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== "chat-history" || !token) return;
    void loadChatSessions();
  }, [activeTab, token]);

  const bootstrapStudent = async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/subjects/manage/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as ListResponse<SubjectItem>;
      const list = parseList(data);
      setSubjects(list);
      if (list.length > 0) {
        setSelectedQuizSubjectId(list[0].id);
      }
    } catch {
      setError("Không tải được danh sách course.");
    } finally {
      setLoading(false);
    }
  };

  const loadChatSessions = async () => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE}/chat/sessions/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as ListResponse<SessionItem>;
      setSessions(parseList(data));
    } catch {
      setError("Không tải được lịch sử chat.");
    }
  };

  const loadMessages = async (sessionId: number) => {
    if (!token) return;
    setActiveSessionId(sessionId);
    try {
      const response = await fetch(`${API_BASE}/chat/messages/?session_id=${sessionId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = (await response.json()) as ListResponse<MessageItem>;
      setHistoryMessages(parseList(data));
    } catch {
      setHistoryMessages([]);
      setError("Không tải được tin nhắn.");
    }
  };

  const submitQuiz = () => {
    const pool = quizQuestions.filter((item) => item.subjectId === selectedQuizSubjectId);
    const questions = pool.length > 0 ? pool : fallbackQuiz(selectedQuizSubjectId || 1);
    if (questions.length === 0) return;
    let correct = 0;
    questions.forEach((question) => {
      if (quizAnswers[question.id] === question.correct) correct += 1;
    });
    const result = { score: correct, total: questions.length };
    setQuizResult(result);
    const attempt: QuizAttempt = {
      id: Date.now(),
      subjectId: selectedQuizSubjectId,
      score: correct,
      total: questions.length,
      created_at: new Date().toISOString(),
    };
    const updated = [attempt, ...quizHistory];
    setQuizHistory(updated);
    localStorage.setItem(`student_quiz_history_${studentId}`, JSON.stringify(updated));
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const subjectMap = useMemo(
    () =>
      subjects.reduce<Record<number, SubjectItem>>((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {}),
    [subjects],
  );

  const activeQuizQuestions = useMemo(() => {
    const fromTeacher = quizQuestions.filter((item) => item.subjectId === selectedQuizSubjectId);
    return fromTeacher.length > 0 ? fromTeacher : fallbackQuiz(selectedQuizSubjectId || 1);
  }, [quizQuestions, selectedQuizSubjectId]);

  const studentNav = [
    { id: "chat", label: "Chatbot", icon: <MessageSquare size={18} /> },
    { id: "quiz", label: "Làm Quiz", icon: <BookOpen size={18} /> },
    { id: "quiz-result", label: "Kết quả Quiz", icon: <Trophy size={18} /> },
    { id: "chat-history", label: "Lịch sử Chat", icon: <History size={18} /> },
    { id: "quiz-history", label: "Lịch sử làm bài", icon: <History size={18} /> },
  ];

  if (!token || userRole !== "STUDENT") return null;

  return (
    <div className={`dashboard-container ${sidebarHidden ? "sidebar-hidden" : ""}`}>
      {!sidebarHidden && (
        <Sidebar
          navItems={studentNav}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          userData={userData}
          onLogout={handleLogout}
        />
      )}

      <main className="dashboard-main">
        <div className="teacher-toolbar">
          <button className="teacher-toolbar-btn" onClick={() => setSidebarHidden((prev) => !prev)}>
            <Menu size={16} />
            {sidebarHidden ? "Hiện sidebar" : "Ẩn sidebar"}
          </button>
          <button className="teacher-toolbar-btn" onClick={() => void bootstrapStudent()}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error ? <div className="teacher-error">{error}</div> : null}
        {loading ? (
          <div className="content-inner"><p>Đang tải dữ liệu...</p></div>
        ) : (
          <div className="dashboard-content">
            {activeTab === "chat" && (
              <div className="content-inner" style={{ maxWidth: "100%", padding: 0 }}>
                <ChatComponent token={token} />
              </div>
            )}

            {activeTab === "quiz" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Làm quiz</h3>
                  <div className="teacher-form">
                    <select
                      value={selectedQuizSubjectId}
                      onChange={(e) => setSelectedQuizSubjectId(Number(e.target.value))}
                    >
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.subject_code} - {subject.subject_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="ui-card">
                  <h3 className="card-title">Bộ câu hỏi</h3>
                  {activeQuizQuestions.map((question) => (
                    <div key={question.id} style={{ marginBottom: 16 }}>
                      <strong>{question.question}</strong>
                      {(["A", "B", "C", "D"] as const).map((key) => (
                        <label key={key} style={{ display: "block", marginTop: 6 }}>
                          <input
                            type="radio"
                            name={`q-${question.id}`}
                            value={key}
                            checked={quizAnswers[question.id] === key}
                            onChange={() => setQuizAnswers((prev) => ({ ...prev, [question.id]: key }))}
                          />
                          {" "}
                          {key === "A" ? question.optionA : key === "B" ? question.optionB : key === "C" ? question.optionC : question.optionD}
                        </label>
                      ))}
                    </div>
                  ))}
                  <button onClick={submitQuiz}>Nộp bài</button>
                </div>
              </div>
            )}

            {activeTab === "quiz-result" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Kết quả quiz gần nhất</h3>
                  {quizResult ? (
                    <p>
                      Điểm: <strong>{quizResult.score}/{quizResult.total}</strong>
                    </p>
                  ) : (
                    <p>Bạn chưa nộp bài quiz nào trong phiên này.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "chat-history" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Lịch sử chat</h3>
                  <div className="teacher-chip-list">
                    {sessions.map((session) => (
                      <button
                        key={session.id}
                        className={`teacher-chip ${activeSessionId === session.id ? "active" : ""}`}
                        onClick={() => void loadMessages(session.id)}
                      >
                        {session.title}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: 16 }}>
                    {historyMessages.length === 0 ? (
                      <p>Chọn session để xem lịch sử hội thoại.</p>
                    ) : (
                      historyMessages.map((message) => (
                        <div key={message.id} style={{ marginBottom: 10 }}>
                          <strong>{message.sender === "USER" ? "Bạn" : "Bot"}:</strong>{" "}
                          {formatMessageContent(message.content)}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "quiz-history" && (
              <div className="content-inner">
                <div className="ui-card">
                  <h3 className="card-title">Lịch sử làm bài</h3>
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Course</th>
                        <th>Điểm</th>
                        <th>Thời gian</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quizHistory.length === 0 ? (
                        <tr><td colSpan={3}>Chưa có lịch sử làm bài.</td></tr>
                      ) : (
                        quizHistory.map((attempt) => (
                          <tr key={attempt.id}>
                            <td>{subjectMap[attempt.subjectId]?.subject_code || attempt.subjectId}</td>
                            <td>{attempt.score}/{attempt.total}</td>
                            <td>{new Date(attempt.created_at).toLocaleString("vi-VN")}</td>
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
