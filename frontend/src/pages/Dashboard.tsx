import { useNavigate } from 'react-router-dom'
import '../styles/Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()

  const handleLogout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const user = localStorage.getItem('user')
  const userData = user ? JSON.parse(user) : null

  return (
    <div className="dashboard-container">
      <nav className="navbar">
        <div className="navbar-brand">FullStack App</div>
        <div className="navbar-menu">
          <span>Xin chào, {userData?.name || userData?.email || 'Bạn'}!</span>
          <button onClick={handleLogout} className="logout-button">
            Đăng Xuất
          </button>
        </div>
      </nav>

      <div className="dashboard-content">
        <h1>Chào mừng đến Dashboard</h1>
        <p>Bạn đã đăng nhập thành công!</p>
        {userData && (
          <div className="user-info">
            <h2>Thông tin người dùng:</h2>
            <pre>{JSON.stringify(userData, null, 2)}</pre>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
