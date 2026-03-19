import { Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';
import styles from './Layout.module.css';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className={styles.layout}>
      <header
        className={styles.header}
        style={{ background: 'linear-gradient(90deg, #7dd3a0 0%, #a7f3d0 50%, #bbf7d0 100%)' }}
      >
        <Link to="/dashboard" className={styles.logo}>
          Soulful Sensory Lab
        </Link>
        <nav className={styles.nav}>
          {user?.role === 'ADMIN' && <Link to="/admin">Dashboard</Link>}
          {user?.role === 'THERAPIST' && <Link to="/therapist">Dashboard</Link>}
          {user?.role === 'PATIENT' && (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/purchase">Purchase</Link>
            </>
          )}
          <Link to="/profile">Profile</Link>
          <span className={styles.user}>
            {user?.firstName} {user?.lastName}
          </span>
          <button onClick={logout} className={styles.logout}>
            Logout
          </button>
        </nav>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
