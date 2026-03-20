import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Layout.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <header className="header">
        <Link to="/" className="logo">IRYS</Link>
        <nav className="nav">
          <Link to="/">Calendar</Link>
          <Link to="/patients">Patients</Link>
          {user?.admin && <Link to="/admin">Admin</Link>}
        </nav>
        <div className="header-actions">
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'light' ? 'Dark mode' : 'Light mode'}>
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <div className="user-menu">
            <span className="username">{user?.username}</span>
            <button onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
