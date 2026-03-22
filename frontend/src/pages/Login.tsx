import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import '../styles/Login.css'

// Bot SVG icon
const BotIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 9a5 5 0 0 0-5 5v2h10v-2a5 5 0 0 0-5-5z"/>
  </svg>
)

const API_BASE = "http://localhost:8000/users"
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ""

// ===== HELPER: extract error message from DRF response =====
const extractError = (data: Record<string, unknown>): string => {
  // Case 1: {error: "string"}
  if (typeof data.error === "string") return data.error
  // Case 2: {detail: "string"}
  if (typeof data.detail === "string") return data.detail
  // Case 3: {detail: {field: ["error"]}}
  if (data.detail && typeof data.detail === "object") {
    const detail = data.detail as Record<string, unknown>
    const firstKey = Object.keys(detail)[0]
    const firstVal = detail[firstKey]
    if (Array.isArray(firstVal) && firstVal.length > 0) return String(firstVal[0])
    if (typeof firstVal === "string") return firstVal
  }
  // Case 4: {field: ["error"]}
  const firstKey = Object.keys(data)[0]
  const firstVal = data[firstKey]
  if (Array.isArray(firstVal) && firstVal.length > 0) return String(firstVal[0])
  return "Đã xảy ra lỗi. Vui lòng thử lại."
}

export default function Login() {
  const navigate = useNavigate()

  // ===== PANEL TOGGLE =====
  const [isRightPanelActive, setIsRightPanelActive] = useState(false)

  // ===== LOGIN FORM STATE =====
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [loginError, setLoginError] = useState("")
  const [loginLoading, setLoginLoading] = useState(false)

  // ===== REGISTER FORM STATE =====
  const [registerFullName, setRegisterFullName] = useState("")
  const [registerEmail, setRegisterEmail] = useState("")
  const [registerPassword, setRegisterPassword] = useState("")
  const [showRegisterPassword, setShowRegisterPassword] = useState(false)
  const [registerPhone, setRegisterPhone] = useState("")
  const [registerRole, setRegisterRole] = useState("STUDENT")
  const [registerError, setRegisterError] = useState("")
  const [registerSuccess, setRegisterSuccess] = useState("")
  const [registerLoading, setRegisterLoading] = useState(false)

  // ===== REDIRECT IF ALREADY LOGGED IN =====
  useEffect(() => {
    const token = localStorage.getItem("authToken")
    if (token) navigate("/dashboard")
  }, [navigate])

  // ===== HANDLE LOGIN =====
  // ===== HANDLE GOOGLE LOGIN =====
  const handleGoogleLogin = async (idToken: string) => {
    setLoginError("")
    setLoginLoading(true)
    try {
      const res = await fetch(`${API_BASE}/google/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_token: idToken }),
      })
      const data = await res.json()
      if (!res.ok) {
        setLoginError(extractError(data as Record<string, unknown>))
        setLoginLoading(false)
        return
      }
      const token = data.access_token || data.token
      if (token) {
        localStorage.setItem("authToken", token)
        if (data.refresh_token) localStorage.setItem("refreshToken", data.refresh_token)
        localStorage.setItem("user", JSON.stringify(data.user || data))
        navigate("/dashboard")
      }
    } catch {
      setLoginError("Không thể kết nối server. Vui lòng thử lại.")
    }
    setLoginLoading(false)
  }

  // Init Google Identity Services
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    const initGoogle = () => {
      if (window.google && GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: { credential: string }) => {
            handleGoogleLogin(response.credential)
          },
        })
        const btn = document.getElementById("google-signin-btn")
        if (btn) {
          window.google.accounts.id.renderButton(btn, {
            theme: "outline",
            size: "large",
            text: "signin_with",
            shape: "rectangular",
          })
        }
      }
    }
    const script = document.getElementById("google-script")
    if (!script) {
      const s = document.createElement("script")
      s.id = "google-script"
      s.src = "https://accounts.google.com/gsi/client"
      s.async = true
      s.defer = true
      s.onload = initGoogle
      document.head.appendChild(s)
    } else {
      initGoogle()
    }
  }, [GOOGLE_CLIENT_ID])

  // Google types
  declare global {
    interface Window {
      google: {
        accounts: {
          id: {
            initialize: (config: Record<string, unknown>) => void
            renderButton: (el: HTMLElement, config: Record<string, unknown>) => void
          }
        }
      }
    }
  }

  const handleLogin = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    setLoginError("")
    setLoginLoading(true)

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Vui lòng nhập đầy đủ email và mật khẩu.")
      setLoginLoading(false)
      return
    }

    try {
      const res = await fetch(`${API_BASE}/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      })

      const data = await res.json()

      if (!res.ok) {
        setLoginError(extractError(data as Record<string, unknown>))
        setLoginLoading(false)
        return
      }

      const token = data.token || data.access_token
      if (token) localStorage.setItem("authToken", token)
      if (data.refresh_token) localStorage.setItem("refreshToken", data.refresh_token)
      localStorage.setItem("user", JSON.stringify(data.user || data))
      navigate("/dashboard")
    } catch {
      setLoginError("Không thể kết nối server. Vui lòng kiểm tra kết nối mạng.")
      setLoginLoading(false)
    }
  }

  // ===== HANDLE REGISTER =====
  const handleRegister = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    setRegisterError("")
    setRegisterSuccess("")
    setRegisterLoading(true)

    if (!registerFullName.trim()) {
      setRegisterError("Vui lòng nhập họ và tên.")
      setRegisterLoading(false)
      return
    }
    if (!registerEmail.trim()) {
      setRegisterError("Vui lòng nhập email.")
      setRegisterLoading(false)
      return
    }
    if (!registerPassword || registerPassword.length < 6) {
      setRegisterError("Mật khẩu phải có ít nhất 6 ký tự.")
      setRegisterLoading(false)
      return
    }

    try {
      const res = await fetch(`${API_BASE}/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: registerFullName.trim(),
          email: registerEmail.trim(),
          password: registerPassword,
          phone: registerPhone.trim(),
          role: registerRole,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setRegisterError(extractError(data as Record<string, unknown>))
        setRegisterLoading(false)
        return
      }

      const token = data.token || data.access_token
      if (token) {
        if (data.refresh_token) localStorage.setItem("refreshToken", data.refresh_token)
        localStorage.setItem("authToken", token)
        localStorage.setItem("user", JSON.stringify(data.user || data))
        navigate("/dashboard")
        return
      }

      setRegisterSuccess(`Tài khoản "${registerEmail.trim()}" đã được tạo! Vui lòng đăng nhập.`)
      setRegisterLoading(false)
      setRegisterFullName("")
      setRegisterEmail("")
      setRegisterPassword("")
      setRegisterPhone("")
      setRegisterRole("STUDENT")
      setTimeout(() => setIsRightPanelActive(false), 2000)
    } catch {
      setRegisterError("Không thể kết nối server. Vui lòng kiểm tra kết nối mạng.")
      setRegisterLoading(false)
    }
  }

  // ===== SWITCH PANEL — clear errors =====
  const switchToSignUp = () => {
    setLoginError("")
    setLoginEmail("")
    setLoginPassword("")
    setRegisterSuccess("")
    setIsRightPanelActive(true)
  }

  const switchToSignIn = () => {
    setRegisterError("")
    setRegisterSuccess("")
    setRegisterEmail("")
    setRegisterPassword("")
    setRegisterFullName("")
    setRegisterPhone("")
    setRegisterRole("STUDENT")
    setIsRightPanelActive(false)
  }

  return (
    <div className="page">
      <div className={`container ${isRightPanelActive ? "right-panel-active" : ""}`}>

        {/* ===== SIGN UP FORM ===== */}
        <div className="form-container sign-up-container">
          <form onSubmit={handleRegister}>
            <div className="form-icon">
              <BotIcon />
            </div>
            <h1>Tạo tài khoản</h1>
            <p className="subtitle">Đăng ký để bắt đầu trò chuyện</p>

            {registerError && (
              <div className="error-message">{registerError}</div>
            )}

            {registerSuccess && (
              <div className="success-message">{registerSuccess}</div>
            )}

            <div className="form-group">
              <label>Họ và tên</label>
              <input
                type="text"
                placeholder="Nhập họ và tên của bạn"
                value={registerFullName}
                onChange={(e) => setRegisterFullName(e.target.value)}
                autoComplete="name"
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="example@email.com"
                value={registerEmail}
                onChange={(e) => setRegisterEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label>Số điện thoại (tùy chọn)</label>
              <input
                type="tel"
                placeholder="0xxxxxxxxx"
                value={registerPhone}
                onChange={(e) => setRegisterPhone(e.target.value)}
                autoComplete="tel"
              />
            </div>

            <div className="form-group">
              <label>Vai trò</label>
              <div className="select-wrapper">
                <select
                  value={registerRole}
                  onChange={(e) => setRegisterRole(e.target.value)}
                >
                  <option value="STUDENT">Học sinh / Sinh viên</option>
                  <option value="TEACHER">Giáo viên / Giảng viên</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Mật khẩu</label>
              <div className="input-password-wrapper">
                <input
                  type={showRegisterPassword ? "text" : "password"}
                  placeholder="Tối thiểu 6 ký tự"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                  tabIndex={-1}
                >
                  {showRegisterPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <button type="submit" disabled={registerLoading}>
              {registerLoading ? (
                <>
                  <span className="btn-spinner" />
                  Đang xử lý...
                </>
              ) : (
                "Đăng ký ngay"
              )}
            </button>

            <div className="switch-link">
              Đã có tài khoản?{" "}
              <a onClick={switchToSignIn}>Đăng nhập</a>
            </div>
          </form>
        </div>

        {/* ===== SIGN IN FORM ===== */}
        <div className="form-container sign-in-container">
          <form onSubmit={handleLogin}>
            <div className="form-icon">
              <BotIcon />
            </div>
            <h1>Chào bạn!</h1>
            <p className="subtitle">Đăng nhập để tiếp tục với chatbot</p>

            {loginError && (
              <div className="error-message">{loginError}</div>
            )}

            {GOOGLE_CLIENT_ID && (
              <div className="google-login-section">
                <div id="google-signin-btn" />
                <div className="google-divider">
                  <span>hoặc</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                placeholder="example@email.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label>Mật khẩu</label>
              <div className="input-password-wrapper">
                <input
                  type={showLoginPassword ? "text" : "password"}
                  placeholder="Nhập mật khẩu của bạn"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  tabIndex={-1}
                >
                  {showLoginPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <span className="forgot-link">Quên mật khẩu?</span>

            <button type="submit" disabled={loginLoading}>
              {loginLoading ? (
                <>
                  <span className="btn-spinner" />
                  Đang đăng nhập...
                </>
              ) : (
                "Đăng nhập"
              )}
            </button>

            <div className="switch-link">
              Chưa có tài khoản?{" "}
              <a onClick={switchToSignUp}>Đăng ký ngay</a>
            </div>
          </form>
        </div>

        {/* ===== OVERLAY ===== */}
        <div className="overlay-container">
          <div className="overlay">

            {/* LEFT PANEL — shown when Sign Up is active */}
            <div className="overlay-panel overlay-left">
              <div className="overlay-bot">
                <BotIcon />
              </div>
              <h1>Chào bạn mới!</h1>
              <p>
                Đã có tài khoản? Đăng nhập ngay để tiếp tục trò chuyện với chatbot hỗ trợ thông minh.
              </p>
              <button type="button" onClick={switchToSignIn}>Đăng nhập</button>
            </div>

            {/* RIGHT PANEL — shown when Sign In is active */}
            <div className="overlay-panel overlay-right">
              <div className="overlay-bot">
                <BotIcon />
              </div>
              <h1>ChatBot Hỗ trợ</h1>
              <p>
                Trò chuyện với chatbot thông minh, giải đáp mọi thắc mắc của bạn 24/7.
              </p>
              <button type="button" onClick={switchToSignUp}>Đăng ký</button>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
