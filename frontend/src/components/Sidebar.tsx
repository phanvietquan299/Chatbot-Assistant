import React from 'react';
import { BookOpen, LogOut, User } from 'lucide-react';
import './Sidebar.css';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface SidebarProps {
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  userData: any;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ navItems, activeTab, onTabChange, userData, onLogout }) => {
  return (
    <aside className="app-sidebar">
      <div className="sidebar-header">
        <div className="brand-icon">
          <BookOpen size={24} color="#ececec" />
        </div>
        {/* Đã bỏ chữ Teacher AI ở đây */}
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-button ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => onTabChange(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">
            <User size={20} color="#ececec" />
          </div>
          <span className="user-name">
            {userData.full_name || userData.name || userData.username || "Giáo viên"}
          </span>
        </div>
        <button className="footer-link logout-btn" onClick={onLogout}>
          <LogOut size={18} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
