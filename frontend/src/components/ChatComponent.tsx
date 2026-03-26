import React, { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Plus, Send, Mic } from "lucide-react"; // Import thêm Mic
import ChatAPI from "../services/chatAPI";
import type {
  ChatMessageItem,
  ChatSessionItem,
  SubjectItem,
} from "../services/chatAPI";
import "./ChatComponent.css";

interface ChatComponentProps {
  token: string | null;
}

const ChatComponent: React.FC<ChatComponentProps> = ({ token }) => {
  // ==========================================
  // GIỮ NGUYÊN TOÀN BỘ LOGIC CỦA BẠN Ở ĐÂY
  // ==========================================
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [activeSubjectCode, setActiveSubjectCode] = useState("CS101");
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSessionItem | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatAPI = useMemo(() => new ChatAPI(token), [token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (!token) {
      setSessions([]);
      setMessages([]);
      setActiveSession(null);
      setSessionsLoading(false);
      return;
    }
    void bootstrapChat();
  }, [token, chatAPI]);

  const bootstrapChat = async () => {
    setSessionsLoading(true);
    setError("");
    try {
      let subjectData: SubjectItem[] = [];
      try {
        subjectData = await chatAPI.getSubjects();
      } catch (err) {
        console.error("Failed to load subjects:", err);
      }
      setSubjects(subjectData);
      if (subjectData.length > 0) {
        setActiveSubjectCode(subjectData[0].subject_code);
      }

      const sessionData = await chatAPI.getSessions();
      setSessions(sessionData);
      if (sessionData.length > 0) {
        const firstSession = sessionData[0];
        setActiveSession(firstSession);
        const matchedSubject = subjectData.find((subject) => subject.id === firstSession.subject);
        if (matchedSubject) {
          setActiveSubjectCode(matchedSubject.subject_code);
        }
        await loadMessages(firstSession.id);
      } else {
        setActiveSession(null);
        setMessages([]);
      }
    } catch (err) {
      console.error("Failed to bootstrap chat:", err);
      setError("Không tải được dữ liệu chat từ server.");
    } finally {
      setSessionsLoading(false);
    }
  };

  const loadMessages = async (sessionId: number) => {
    try {
      const data = await chatAPI.getMessages(sessionId);
      setMessages(data);
    } catch (err) {
      console.error("Failed to load messages:", err);
      setMessages([]);
      setError("Không tải được tin nhắn.");
    }
  };

  const refreshSessions = async (preferredSessionId?: number) => {
    const sessionData = await chatAPI.getSessions();
    setSessions(sessionData);
    if (sessionData.length === 0) {
      setActiveSession(null);
      setMessages([]);
      return;
    }

    const selected = preferredSessionId
      ? sessionData.find((session) => session.id === preferredSessionId) || sessionData[0]
      : sessionData[0];
    setActiveSession(selected);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || loading || !input.trim()) return;

    const userMessage = input.trim();
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await chatAPI.sendMessage(
        userMessage,
        activeSubjectCode,
        activeSession?.id,
      );
      const nextSessionId = response.session_id || activeSession?.id;
      if (nextSessionId) {
        await loadMessages(nextSessionId);
      }
      await refreshSessions(nextSessionId);
    } catch (err) {
      console.error("Error sending message:", err);
      setError("Không gửi được tin nhắn. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const createNewSession = async () => {
    if (!token || loading) return;
    if (subjects.length === 0) {
      setError("Không có môn học để tạo phiên chat.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const activeSubject =
        subjects.find((subject) => subject.subject_code === activeSubjectCode) || subjects[0];
      const newSession = await chatAPI.createSession(
        `New Chat - ${new Date().toLocaleString()}`,
        activeSubject.id,
      );
      setSessions((prev) => [newSession, ...prev]);
      setActiveSession(newSession);
      setMessages([]);
      setActiveSubjectCode(activeSubject.subject_code);
    } catch (err) {
      console.error("Error creating session:", err);
      setError("Không tạo được phiên chat mới.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSession = async (session: ChatSessionItem) => {
    setActiveSession(session);
    const matchedSubject = subjects.find((subject) => subject.id === session.subject);
    if (matchedSubject) {
      setActiveSubjectCode(matchedSubject.subject_code);
    }
    await loadMessages(session.id);
  };

  const formatMessageContent = (content: unknown) => {
    if (typeof content === "string") return content;
    if (content && typeof content === "object" && "content" in content) {
      const value = (content as { content?: unknown }).content;
      return typeof value === "string" ? value : JSON.stringify(content);
    }
    return JSON.stringify(content);
  };

  const formatSources = (metadata: Record<string, unknown> | undefined) => {
    if (!metadata) return null;
    const sources = metadata.sources;
    if (!Array.isArray(sources) || sources.length === 0) return null;
    return sources.map((item) => String(item)).join(", ");
  };

  // ==========================================
  // CHỈ THAY ĐỔI UI TỪ ĐOẠN NÀY TRỞ XUỐNG
  // ==========================================
  return (
    <div className="chat-component-wrapper dark-mode">
      {/* ===== SESSIONS SIDEBAR ===== */}
      <div className="chat-sessions-panel">
        <button
          className="comp-new-chat-btn"
          onClick={createNewSession}
          disabled={!token || loading}
        >
          <Plus size={16} /> Chat mới
        </button>

        <div className="chat-subject-picker">
          <label>Course chat</label>
          <select
            value={activeSubjectCode}
            onChange={(e) => setActiveSubjectCode(e.target.value)}
            disabled={loading || subjects.length === 0}
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.subject_code}>
                {subject.subject_code} - {subject.subject_name}
              </option>
            ))}
          </select>
        </div>

        <div className="comp-sessions-list">
          {sessionsLoading ? (
            <div className="comp-loading">Đang tải...</div>
          ) : sessions.length === 0 ? (
            <div className="comp-empty-sessions">Chưa có cuộc trò chuyện nào</div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className={`comp-session-item ${activeSession?.id === session.id ? "active" : ""}`}
                onClick={() => handleSelectSession(session)}
              >
                <MessageSquare size={14} />
                <div className="comp-session-info">
                  <p className="comp-session-title">{session.title}</p>
                  <span className="comp-session-time">
                    {new Date(session.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ===== MAIN CHAT PANEL ===== */}
      <div className="chat-main-panel">
        <div className="comp-messages-container">
          {messages.length === 0 ? (
            <div className="comp-empty-chat">
              <h1>ChatGPT</h1>
              <p>{token ? "Bạn muốn giúp gì hôm nay?" : "Vui lòng đăng nhập để chat"}</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="comp-msg-row">
                <div className="comp-msg-content">
                  {/* Bỏ bubble, thay bằng Tên + Text */}
                  <span className="msg-sender-name">
                    {msg.sender === "USER" ? "Bạn" : "ChatGPT"}
                  </span>
                  <div className="msg-text">{formatMessageContent(msg.content)}</div>
                  {msg.sender === "BOT" && (
                    <small className="msg-source">
                      {formatSources(msg.metadata) ? `Nguồn: ${formatSources(msg.metadata)}` : "Nguồn: chưa có citation từ backend"}
                    </small>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="comp-msg-row bot">
              <div className="comp-msg-content">
                <span className="msg-sender-name">ChatGPT</span>
                <div className="msg-text typing">Đang suy nghĩ...</div>
              </div>
            </div>
          )}
          {error && <div className="comp-error-msg">{error}</div>}
          <div ref={messagesEndRef} />
        </div>

        {/* ===== CHATGPT STYLE INPUT AREA ===== */}
        <div className="chat-input-wrapper">
          <form className="chat-input-box" onSubmit={handleSendMessage}>
            <button type="button" className="icon-btn" title="Đính kèm file">
              <Plus size={20} />
            </button>
            <input
              type="text"
              placeholder="Hỏi bất kỳ điều gì..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading || !token}
            />
            <button type="button" className="icon-btn mic-btn" title="Nhập giọng nói">
              <Mic size={20} />
            </button>
            <button
              type="submit"
              className={`icon-btn send-btn ${input.trim() ? "active" : ""}`}
              disabled={loading || !input.trim() || !token}
            >
              <Send size={18} />
            </button>
          </form>
          <div className="chat-footer-text">
            ChatGPT có thể mắc lỗi. Hãy kiểm tra các thông tin quan trọng. Vui lòng tham khảo <a href="#">Tùy chọn cookie</a>.
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatComponent;
