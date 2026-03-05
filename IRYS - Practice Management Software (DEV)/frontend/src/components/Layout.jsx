import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ProfileImage from './ProfileImage';
import ProfileModal from './ProfileModal';
import './Layout.css';

export default function Layout() {
  const { user, logout, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState('profile');
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMenuOpen(false);
    setProfileDropdownOpen(false);
  };

  const closeMenu = () => setMenuOpen(false);

  const openProfileModal = (tab = 'profile') => {
    setProfileDropdownOpen(false);
    setProfileModalTab(tab);
    setProfileModalOpen(true);
  };

  const handleProfileSaved = () => {
    refreshUser?.();
  };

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
          <div className="user-menu" ref={profileDropdownRef}>
            <button
              className="user-menu-trigger"
              onClick={() => setProfileDropdownOpen((o) => !o)}
              aria-expanded={profileDropdownOpen}
              aria-haspopup="true"
            >
              <ProfileImage user={user} size="sm" />
              <span className="username">
                {user?.first_name || user?.email}
              </span>
              <span className="user-menu-chevron">▾</span>
            </button>
            {profileDropdownOpen && (
              <div className="user-menu-dropdown">
                <button type="button" onClick={() => openProfileModal('profile')}>Edit Profile</button>
                <button type="button" onClick={() => openProfileModal('password')}>Change Password</button>
                <button type="button" onClick={handleLogout}>Logout</button>
              </div>
            )}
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
            <ProfileImage user={user} size="sm" />
            <span>{user?.first_name || user?.email}</span>
          </div>
          <button type="button" className="nav-dropdown-profile" onClick={() => { openProfileModal('profile'); closeMenu(); }}>Edit Profile</button>
          <button type="button" className="nav-dropdown-profile" onClick={() => { openProfileModal('password'); closeMenu(); }}>Change Password</button>
          <button className="nav-dropdown-logout" onClick={handleLogout}>Logout</button>
        </div>
      )}
      {profileModalOpen && user && (
        <ProfileModal
          user={user}
          initialTab={profileModalTab}
          onClose={() => setProfileModalOpen(false)}
          onSaved={handleProfileSaved}
        />
      )}
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
