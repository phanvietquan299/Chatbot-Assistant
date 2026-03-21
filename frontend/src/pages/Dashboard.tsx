import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

const AdminIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm9 4H3v-1a9 9 0 0 1 18 0v1z" fill="none" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

const BotIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 9a5 5 0 0 0-5 5v2h10v-2a5 5 0 0 0-5-5z"/>
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="16" height="16">
    <path d="M12 4v16m8-8H4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="18" height="18">
    <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14l5-5-5-5m5 5H9"/>
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
  </svg>
);

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="14" height="14">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const UserDotIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="16" height="16">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" width="48" height="48">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
);

interface Message {
  id: string | number;
  sender: "user" | "bot";
  content: string;
  time: string;
}

interface ChatSession {
  id: string | number;
  title: string;
  messages: Message[];
}

const MAX_GUEST_MESSAGES = 10;
const GUEST_DISPLAY_NAME = "Khách";
const API_BASE = "http://localhost:8000";
const GUEST_ID_KEY = "guestChatId";

const SUGGESTIONS = [
  "Hướng dẫn đăng ký học phần",
  "Tín chỉ tốt nghiệp là gì?",
  "Lịch thi học kỳ ở đâu?",
  "Cách liên hệ phòng đào tạo",
  "Quy định về điểm rèn luyện",
];

const formatTime = (dateStr?: string) => {
  if (dateStr) return new Date(dateStr).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
};

const getInitials = (name: string) => name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

function getGuestId() {
  const existing = localStorage.getItem(GUEST_ID_KEY);
  if (existing) return existing;
  const generated = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(GUEST_ID_KEY, generated);
  return generated;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [user] = useState(() => {
    const stored = localStorage.getItem("user");
    try { return stored ? JSON.parse(stored) : null; } catch { return null; }
  });

  const [token] = useState(() => localStorage.getItem("authToken"));
  const isLoggedIn = !!token;

  const [activeChatId, setActiveChatId] = useState<string | number | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const activeSession = sessions.find((s) => s.id === activeChatId);
  const messages = activeSession?.messages ?? [];
  const totalGuestMessages = sessions.reduce((sum, s) => sum + s.messages.filter((m) => m.sender === "user").length, 0);
  const guestLimitReached = !isLoggedIn && totalGuestMessages >= MAX_GUEST_MESSAGES;

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  useEffect(() => { scrollToBottom(); }, [messages, isTyping]);

  const buildHeaders = useCallback(() => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    else headers["X-Guest-Id"] = getGuestId();
    return headers;
  }, [token]);

  const loadMessages = useCallback(async (sessionId: string | number) => {
    try {
      const res = await fetch(`${API_BASE}/chat/messages/?session=${sessionId}`, { headers: buildHeaders() });
      if (!res.ok) return;
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.results || []);
      const msgs: Message[] = list.map((m: Record<string, unknown>) => ({
        id: m.id as string | number,
        sender: (m.sender as string) === "USER" ? "user" : "bot",
        content: (m.content as string) || "",
        time: formatTime(m.created_at as string),
      }));
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, messages: msgs } : s)));
    } catch {
      // ignore
    }
  }, [buildHeaders]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await fetch(`${API_BASE}/chat/sessions/`, { headers: buildHeaders() });
      if (!res.ok) throw new Error("load sessions failed");
      const data = await res.json();
      const list = Array.isArray(data) ? data : (data.results || []);
      const loaded: ChatSession[] = list.map((s: Record<string, unknown>) => ({
        id: s.id as string | number,
        title: (s.title as string) || "Cuộc trò chuyện",
        messages: [],
      }));

      if (loaded.length === 0) {
        const local = [{ id: `local-${Date.now()}`, title: "Cuộc trò chuyện mới", messages: [] }];
        setSessions(local);
        setActiveChatId(local[0].id);
      } else {
        setSessions(loaded);
        setActiveChatId((prev) => (prev && loaded.some((s) => s.id === prev) ? prev : loaded[0].id));
      }
    } catch {
      const local = [{ id: `local-${Date.now()}`, title: "Cuộc trò chuyện mới", messages: [] }];
      setSessions(local);
      setActiveChatId(local[0].id);
    } finally {
      setLoadingSessions(false);
    }
  }, [buildHeaders]);

  useEffect(() => { loadSessions(); }, [loadSessions]);
  useEffect(() => {
    if (activeChatId && typeof activeChatId === "number") loadMessages(activeChatId);
  }, [activeChatId, loadMessages]);

  const handleLogout = async () => {
    const storedToken = localStorage.getItem("authToken");
    if (storedToken) {
      try {
        await fetch(`${API_BASE}/users/logout/`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${storedToken}` },
          body: JSON.stringify({ refresh_token: "" }),
        });
      } catch {
        // ignore
      }
    }
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleNewChat = () => {
    if (!isLoggedIn && guestLimitReached) return;
    const newId = `local-${Date.now()}`;
    const newSession: ChatSession = { id: newId, title: "Cuộc trò chuyện mới", messages: [] };
    setSessions((prev) => [newSession, ...prev]);
    setActiveChatId(newId);
    setInputText("");
  };

  const handleDeleteSession = async (e: React.MouseEvent, sessionId: string | number) => {
    e.stopPropagation();

    if (typeof sessionId === "number") {
      try {
        await fetch(`${API_BASE}/chat/sessions/${sessionId}/`, {
          method: "DELETE",
          headers: buildHeaders(),
        });
      } catch {
        // ignore
      }
    }

    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh: ChatSession = { id: `local-${Date.now()}`, title: "Cuộc trò chuyện mới", messages: [] };
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (sessionId === activeChatId) setActiveChatId(remaining[0].id);
      return remaining;
    });
  };

  const handleCopyChat = () => {
    const text = messages.map((m) => `${m.sender === "user" ? "Tôi" : "Bot"} [${m.time}]: ${m.content}`).join("\n");
    navigator.clipboard.writeText(text).catch(() => {});
  };

  const handleSend = async () => {
    if (!inputText.trim() || isTyping) return;
    if (!isLoggedIn && guestLimitReached) return;

    const sentText = inputText.trim();
    const userMsg: Message = { id: `temp-${Date.now()}`, sender: "user", content: sentText, time: formatTime() };

    setSessions((prev) => {
      if (!activeChatId) return prev;
      return prev.map((s) => (
        s.id === activeChatId
          ? {
              ...s,
              title: s.messages.length === 0 ? `${sentText.slice(0, 30)}${sentText.length > 30 ? "..." : ""}` : s.title,
              messages: [...s.messages, userMsg],
            }
          : s
      ));
    });

    setInputText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setIsTyping(true);

    try {
      const payload: Record<string, unknown> = { message: sentText };
      if (typeof activeChatId === "number") payload.session_id = activeChatId;

      const res = await fetch(`${API_BASE}/chat/`, {
        method: "POST",
        headers: buildHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("send failed");
      const data = await res.json();
      const serverSessionId = data.session_id as number | undefined;

      await loadSessions();
      if (serverSessionId) {
        setActiveChatId(serverSessionId);
        await loadMessages(serverSessionId);
      }
    } catch {
      const errMsg: Message = {
        id: `err-${Date.now()}`,
        sender: "bot",
        content: "⚠️ Không thể kết nối server. Vui lòng kiểm tra kết nối mạng.",
        time: formatTime(),
      };
      setSessions((prev) => prev.map((s) => (s.id === activeChatId ? { ...s, messages: [...s.messages, errMsg] } : s)));
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const handleSuggestionClick = (text: string) => {
    if (!isLoggedIn && guestLimitReached) return;
    setInputText(text);
  };

  const displayName = user?.full_name || user?.name || user?.email || GUEST_DISPLAY_NAME;
  const remainingGuest = Math.max(0, MAX_GUEST_MESSAGES - totalGuestMessages);

  return (
    <div className="dashboard-container">
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="bot-logo"><BotIcon size={20} /></div>
          <div className="brand-text">AI <span>ChatBot</span></div>
        </div>

        {isLoggedIn ? (
          <>
            <div className="navbar-status"><div className="status-dot" />Online</div>
            <div className="navbar-menu">
              {user?.role === "ADMIN" && <button className="admin-nav-btn" onClick={() => navigate("/admin")}><AdminIcon /> Quản trị</button>}
              {user?.role === "TEACHER" && <button className="admin-nav-btn" onClick={() => navigate("/teacher")}>Trang GV</button>}
              {user?.role === "STUDENT" && <button className="admin-nav-btn" onClick={() => navigate("/student")}>Trang SV</button>}
              <div className="navbar-user">
                <div className="user-avatar">{getInitials(displayName)}</div>
                <div className="user-info-nav">
                  <span className="user-name-nav">{displayName}</span>
                  <span className="user-role-nav">{user?.role || "user"}</span>
                </div>
              </div>
              <button className="logout-button" onClick={handleLogout}><LogoutIcon /> Đăng Xuất</button>
            </div>
          </>
        ) : (
          <div className="navbar-menu">
            <div className="guest-badge">👤 Khách {remainingGuest > 0 && <span className="guest-count">{remainingGuest}/{MAX_GUEST_MESSAGES} tin nhắn</span>}</div>
            <button className="navbar-login-btn" onClick={() => navigate("/login")}>Đăng nhập</button>
          </div>
        )}
      </nav>

      <div className="chat-layout">
        <aside className="sidebar">
          <div className="sidebar-header">
            <button className={`new-chat-btn ${!isLoggedIn && guestLimitReached ? "new-chat-btn-disabled" : ""}`} onClick={handleNewChat}>
              <PlusIcon /> Cuộc trò chuyện mới
            </button>
          </div>

          <div className="chat-history">
            <div className="sidebar-section-title">Lịch sử chat</div>
            {loadingSessions ? (
              <div style={{ padding: "12px", color: "rgba(255,255,255,0.4)", fontSize: "13px" }}>Đang tải...</div>
            ) : sessions.map((session) => (
              <div key={session.id} className={`chat-item ${session.id === activeChatId ? "active" : ""}`} onClick={() => setActiveChatId(session.id)}>
                <ChatIcon />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.title}</span>
                {sessions.length > 1 && (
                  <button onClick={(e) => handleDeleteSession(e, session.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.3)", padding: "2px", display: "flex", alignItems: "center" }} title="Xóa">
                    <TrashIcon />
                  </button>
                )}
              </div>
            ))}
          </div>

          {isLoggedIn && (
            <div className="sidebar-footer">
              <button className="sidebar-footer-btn"><SettingsIcon /> Cài đặt</button>
            </div>
          )}
        </aside>

        <main className="chat-main">
          <div className="chat-header">
            <div className="chat-header-info">
              <span className="chat-header-title">{activeSession?.title || "Cuộc trò chuyện mới"}</span>
              <span className="chat-header-subtitle">
                {messages.length} tin nhắn{isLoggedIn ? " · AI ChatBot hỗ trợ 24/7" : ` · Chat tự do · ${remainingGuest} tin nhắn còn lại`}
              </span>
            </div>
            <div className="chat-header-actions">
              <button className="chat-action-btn" onClick={handleCopyChat} title="Copy cuộc trò chuyện"><CopyIcon /></button>
              {activeChatId && <button className="chat-action-btn" onClick={(e) => handleDeleteSession(e, activeChatId)} title="Xóa cuộc trò chuyện"><TrashIcon /></button>}
            </div>
          </div>

          <div className="messages-area">
            {messages.length === 0 ? (
              <div className="welcome-message">
                <div className="welcome-icon"><BotIcon size={38} /></div>
                <h2>Xin chào{isLoggedIn ? `, ${displayName.split(" ")[0]}` : "!"}</h2>
                <p>
                  {isLoggedIn
                    ? "Tôi là chatbot hỗ trợ thông minh. Hãy đặt câu hỏi hoặc chọn gợi ý bên dưới."
                    : `Bạn đang chat không cần đăng nhập. Còn ${remainingGuest} tin nhắn.`}
                </p>
                <div className="suggestion-chips">
                  {SUGGESTIONS.map((s, i) => <button key={i} className={`chip ${!isLoggedIn && guestLimitReached ? "chip-disabled" : ""}`} onClick={() => handleSuggestionClick(s)}>{s}</button>)}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                    <div className={`message-avatar ${msg.sender === "bot" ? "bot" : "user-msg"}`}>
                      {msg.sender === "bot" ? <BotIcon size={16} /> : <UserDotIcon />}
                    </div>
                    <div className="message-content">
                      <div className="message-bubble">{msg.content}</div>
                      <div className="message-time">{msg.time}</div>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="message-wrapper bot">
                    <div className="message-avatar bot"><BotIcon size={16} /></div>
                    <div className="message-content"><div className="message-bubble typing-indicator"><span /><span /><span /></div></div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {guestLimitReached ? (
            <div className="login-required-overlay">
              <div className="login-required-box">
                <div className="login-required-icon"><LockIcon /></div>
                <h3>Bạn đã sử dụng hết {MAX_GUEST_MESSAGES} tin nhắn miễn phí!</h3>
                <p>Hãy đăng nhập hoặc đăng ký tài khoản để tiếp tục trò chuyện không giới hạn.</p>
                <button className="login-required-btn" onClick={() => navigate("/login")}>Đăng nhập / Đăng ký ngay</button>
              </div>
            </div>
          ) : (
            <div className="input-area">
              {!isLoggedIn && remainingGuest <= 3 && remainingGuest > 0 && (
                <div className="guest-warning">⚠️ Chỉ còn {remainingGuest} tin nhắn miễn phí. <span className="guest-warning-link" onClick={() => navigate("/login")}>Đăng nhập ngay</span> để chat không giới hạn.</div>
              )}
              <div className="input-wrapper">
                <textarea
                  ref={textareaRef}
                  className="chat-input"
                  placeholder={isLoggedIn ? "Nhập tin nhắn..." : `Nhập tin nhắn... (${remainingGuest} tin nhắn còn lại)`}
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  rows={1}
                />
                <button className="send-button" onClick={handleSend}><SendIcon /></button>
              </div>
              <div className="input-hint">Nhấn Enter để gửi · Shift + Enter để xuống dòng{!isLoggedIn && " · Chat không cần đăng nhập"}</div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
