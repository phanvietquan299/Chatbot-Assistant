import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

// ===== SVG ICONS =====
const BotIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 9a5 5 0 0 0-5 5v2h10v-2a5 5 0 0 0-5-5z"/>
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

// ===== TYPES =====
interface Message {
  id: string;
  sender: "user" | "bot";
  content: string;
  time: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
}

// ===== CONSTANTS =====
const MAX_GUEST_MESSAGES = 10;
const GUEST_DISPLAY_NAME = "Khách";
const API_CHAT = "http://localhost:8000/api/chat/";

const SUGGESTIONS = [
  "Hướng dẫn đăng ký học phần",
  "Tín chỉ tốt nghiệp là gì?",
  "Lịch thi học kỳ ở đâu?",
  "Cách liên hệ phòng đào tạo",
  "Quy định về điểm rèn luyện",
];

// ===== HELPERS =====
const formatTime = (date: Date) =>
  date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

// ===== COMPONENT =====
function Dashboard() {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ===== STATE =====
  const [user] = useState(() => {
    const stored = localStorage.getItem("user");
    try {
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [token] = useState(() => localStorage.getItem("authToken"));
  const isLoggedIn = !!token;

  const [activeChatId, setActiveChatId] = useState<string | null>("1");
  const [sessions, setSessions] = useState<ChatSession[]>([
    { id: "1", title: "Cuộc trò chuyện mới", messages: [] },
  ]);

  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const activeSession = sessions.find((s) => s.id === activeChatId) || sessions[0];
  const messages = activeSession.messages;

  // Tổng tin nhắn để giới hạn guest
  const totalGuestMessages = sessions.reduce((sum, s) => sum + s.messages.filter(m => m.sender === "user").length, 0);

  const guestLimitReached = !isLoggedIn && totalGuestMessages >= MAX_GUEST_MESSAGES;

  // ===== EFFECTS =====
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // ===== HANDLERS =====
  const handleLogout = async () => {
    const token = localStorage.getItem("authToken");
    if (token) {
      try {
        await fetch("http://localhost:8000/api/users/logout/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({ refresh_token: "" }),
        });
      } catch {
        // ignore errors — always clear local storage
      }
    }
    localStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleNewChat = () => {
    if (!isLoggedIn && totalGuestMessages >= MAX_GUEST_MESSAGES) return;

    const newId = String(Date.now());
    const newSession: ChatSession = {
      id: newId,
      title: "Cuộc trò chuyện mới",
      messages: [],
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveChatId(newId);
    setInputText("");
  };

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh: ChatSession = { id: String(Date.now()), title: "Cuộc trò chuyện mới", messages: [] };
        setActiveChatId(fresh.id);
        return [fresh];
      }
      if (sessionId === activeChatId) {
        setActiveChatId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleCopyChat = () => {
    const text = messages.map(m => `${m.sender === "user" ? "Tôi" : "Bot"} [${m.time}]: ${m.content}`).join("\n");
    navigator.clipboard.writeText(text).catch(() => {});
  };

  const handleSend = async () => {
    if (!inputText.trim() || isTyping) return;
    if (!isLoggedIn && totalGuestMessages >= MAX_GUEST_MESSAGES) return;

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      sender: "user",
      content: inputText.trim(),
      time: formatTime(new Date()),
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeChatId
          ? {
              ...s,
              title:
                s.messages.length === 0
                  ? inputText.trim().slice(0, 30) + (inputText.trim().length > 30 ? "..." : "")
                  : s.title,
              messages: [...s.messages, userMsg],
            }
          : s
      )
    );

    const sentText = inputText.trim();
    setInputText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    // Gọi API thật
    setIsTyping(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(API_CHAT, {
        method: "POST",
        headers,
        body: JSON.stringify({ message: sentText }),
      });

      const data = await res.json();
      const botContent = data.response || data.reply || data.message || data.answer || "Xin lỗi, tôi chưa có câu trả lời cho bạn.";

      const botMsg: Message = {
        id: `msg-${Date.now()}-bot`,
        sender: "bot",
        content: botContent,
        time: formatTime(new Date()),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeChatId ? { ...s, messages: [...s.messages, botMsg] } : s
        )
      );
    } catch {
      const errMsg: Message = {
        id: `msg-${Date.now()}-err`,
        sender: "bot",
        content: "⚠️ Không thể kết nối server. Vui lòng kiểm tra kết nối mạng.",
        time: formatTime(new Date()),
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeChatId ? { ...s, messages: [...s.messages, errMsg] } : s
        )
      );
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

  const handleSuggestionClick = (text: string) => {
    if (!isLoggedIn && totalGuestMessages >= MAX_GUEST_MESSAGES) return;
    setInputText(text);
  };

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  const displayName = user?.full_name || user?.name || user?.email || GUEST_DISPLAY_NAME;
  const remainingGuest = Math.max(0, MAX_GUEST_MESSAGES - totalGuestMessages);

  return (
    <div className="dashboard-container">
      {/* ===== NAVBAR ===== */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="bot-logo">
            <BotIcon size={20} />
          </div>
          <div className="brand-text">
            AI <span>ChatBot</span>
          </div>
        </div>

        {isLoggedIn ? (
          <>
            <div className="navbar-status">
              <div className="status-dot" />
              Online
            </div>
            <div className="navbar-menu">
              <div className="navbar-user">
                <div className="user-avatar">
                  {getInitials(displayName)}
                </div>
                <div className="user-info-nav">
                  <span className="user-name-nav">{displayName}</span>
                  <span className="user-role-nav">{user?.role || "user"}</span>
                </div>
              </div>
              <button className="logout-button" onClick={handleLogout}>
                <LogoutIcon />
                Đăng Xuất
              </button>
            </div>
          </>
        ) : (
          <div className="navbar-menu">
            <div className="guest-badge">
              👤 Khách
              {remainingGuest > 0 && (
                <span className="guest-count">
                  {remainingGuest}/{MAX_GUEST_MESSAGES} tin nhắn
                </span>
              )}
            </div>
            <button
              className="navbar-login-btn"
              onClick={() => navigate("/login")}
            >
              Đăng nhập
            </button>
          </div>
        )}
      </nav>

      {/* ===== CHAT LAYOUT ===== */}
      <div className="chat-layout">
        {/* SIDEBAR */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <button
              className={`new-chat-btn ${!isLoggedIn && guestLimitReached ? "new-chat-btn-disabled" : ""}`}
              onClick={handleNewChat}
              title={!isLoggedIn && guestLimitReached ? "Hãy đăng nhập để tiếp tục chat" : ""}
            >
              <PlusIcon />
              Cuộc trò chuyện mới
            </button>
          </div>

          <div className="chat-history">
            <div className="sidebar-section-title">Lịch sử chat</div>
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`chat-item ${session.id === activeChatId ? "active" : ""}`}
                onClick={() => setActiveChatId(session.id)}
              >
                <ChatIcon />
                <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {session.title}
                </span>
                {sessions.length > 1 && (
                  <button
                    onClick={(e) => handleDeleteSession(e, session.id)}
                    style={{
                      background: "none", border: "none", cursor: "pointer",
                      color: "rgba(255,255,255,0.3)", padding: "2px", fontSize: "12px",
                      display: "flex", alignItems: "center",
                    }}
                    title="Xóa"
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
            ))}
          </div>

          {isLoggedIn && (
            <div className="sidebar-footer">
              <button className="sidebar-footer-btn">
                <SettingsIcon />
                Cài đặt
              </button>
            </div>
          )}
        </aside>

        {/* CHAT MAIN */}
        <main className="chat-main">
          {/* Chat header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <span className="chat-header-title">{activeSession.title}</span>
              <span className="chat-header-subtitle">
                {messages.length} tin nhắn
                {isLoggedIn
                  ? " · AI ChatBot hỗ trợ 24/7"
                  : ` · Chat tự do · ${remainingGuest} tin nhắn còn lại`}
              </span>
            </div>
            <div className="chat-header-actions">
              <button className="chat-action-btn" onClick={handleCopyChat} title="Copy cuộc trò chuyện">
                <CopyIcon />
              </button>
              <button className="chat-action-btn" onClick={(e) => activeChatId && handleDeleteSession(e, activeChatId)} title="Xóa cuộc trò chuyện">
                <TrashIcon />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="messages-area">
            {messages.length === 0 ? (
              /* Welcome screen */
              <div className="welcome-message">
                <div className="welcome-icon">
                  <BotIcon size={38} />
                </div>
                <h2>Xin chào{isLoggedIn ? `, ${displayName.split(" ")[0]}` : "!"}</h2>
                <p>
                  {isLoggedIn
                    ? "Tôi là chatbot hỗ trợ giảng viên thông minh. Hãy đặt câu hỏi hoặc chọn một gợi ý bên dưới để bắt đầu."
                    : `Bạn đang chat không cần đăng nhập. Bạn còn ${remainingGuest} tin nhắn trước khi cần đăng nhập.`}
                </p>
                <div className="suggestion-chips">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={i}
                      className={`chip ${!isLoggedIn && guestLimitReached ? "chip-disabled" : ""}`}
                      onClick={() => handleSuggestionClick(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div key={msg.id} className={`message-wrapper ${msg.sender}`}>
                    <div className={`message-avatar ${msg.sender === "bot" ? "bot" : "user-msg"}`}>
                      {msg.sender === "bot" ? (
                        <BotIcon size={16} />
                      ) : (
                        <UserDotIcon />
                      )}
                    </div>
                    <div className="message-content">
                      <div className="message-bubble">{msg.content}</div>
                      <div className="message-time">{msg.time}</div>
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="message-wrapper bot">
                    <div className="message-avatar bot">
                      <BotIcon size={16} />
                    </div>
                    <div className="message-content">
                      <div className="message-bubble typing-indicator">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* ===== INPUT ===== */}
          {guestLimitReached ? (
            <div className="login-required-overlay">
              <div className="login-required-box">
                <div className="login-required-icon">
                  <LockIcon />
                </div>
                <h3>Bạn đã sử dụng hết {MAX_GUEST_MESSAGES} tin nhắn miễn phí!</h3>
                <p>
                  Hãy đăng nhập hoặc đăng ký tài khoản để tiếp tục trò chuyện với chatbot không giới hạn.
                </p>
                <button
                  className="login-required-btn"
                  onClick={() => navigate("/login")}
                >
                  Đăng nhập / Đăng ký ngay
                </button>
              </div>
            </div>
          ) : (
            <div className="input-area">
              {!isLoggedIn && remainingGuest <= 3 && remainingGuest > 0 && (
                <div className="guest-warning">
                  ⚠️ Chỉ còn {remainingGuest} tin nhắn miễn phí.{" "}
                  <span
                    className="guest-warning-link"
                    onClick={() => navigate("/login")}
                  >
                    Đăng nhập ngay
                  </span>{" "}
                  để chat không giới hạn.
                </div>
              )}
              <div className="input-wrapper">
                <textarea
                  ref={textareaRef}
                  className="chat-input"
                  placeholder={
                    isLoggedIn
                      ? "Nhập tin nhắn..."
                      : `Nhập tin nhắn... (${remainingGuest} tin nhắn còn lại)`
                  }
                  value={inputText}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  rows={1}
                />
                <button className="send-button" onClick={handleSend}>
                  <SendIcon />
                </button>
              </div>
              <div className="input-hint">
                Nhấn Enter để gửi · Shift + Enter để xuống dòng
                {!isLoggedIn && " · Chat không cần đăng nhập"}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
