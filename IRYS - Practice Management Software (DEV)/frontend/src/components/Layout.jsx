import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="layout">
      <header className="header">
        <Link to="/" className="logo" onClick={closeMenu}>IRIS</Link>
        <nav className="nav nav-desktop">
          <Link to="/">Calendar</Link>
          <Link to="/patients">Patients</Link>
          {user?.admin && <Link to="/admin">Admin</Link>}
        </nav>
        <div className="header-actions header-actions-desktop">
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'light' ? 'Dark mode' : 'Light mode'}>
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <div className="user-menu">
            <span className="username">{user?.username}</span>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </div>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
          {menuOpen ? '✕' : '☰'}
        </button>
      </header>
      {menuOpen && (
        <div className="nav-dropdown">
          <Link to="/" onClick={closeMenu}>Calendar</Link>
          <Link to="/patients" onClick={closeMenu}>Patients</Link>
          {user?.admin && <Link to="/admin" onClick={closeMenu}>Admin</Link>}
          <button className="theme-toggle-dropdown" onClick={() => { toggleTheme(); closeMenu(); }}>
            {theme === 'light' ? '🌙 Dark mode' : '☀️ Light mode'}
          </button>
          <div className="nav-dropdown-user">
            <span>{user?.username}</span>
          </div>
          <button className="nav-dropdown-logout" onClick={handleLogout}>Logout</button>
        </div>
      )}
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
