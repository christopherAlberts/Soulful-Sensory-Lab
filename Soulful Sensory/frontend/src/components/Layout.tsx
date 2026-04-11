import { Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import styles from './Layout.module.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

  return (
    <div className={styles.layout}>
      <header
        className={styles.header}
        style={{ background: 'linear-gradient(90deg, #7dd3a0 0%, #a7f3d0 50%, #bbf7d0 100%)' }}
      >
        <Link to="/dashboard" className={styles.logo}>
          {t('nav.logo')}
        </Link>
        <nav className={styles.nav}>
          {user?.role === 'ADMIN' && <Link to="/admin">{t('nav.dashboard')}</Link>}
          {user?.role === 'THERAPIST' && <Link to="/therapist">{t('nav.dashboard')}</Link>}
          {user?.role === 'PATIENT' && (
            <>
              <Link to="/dashboard">{t('nav.dashboard')}</Link>
              <Link to="/purchase">{t('nav.purchase')}</Link>
            </>
          )}
          <LanguageSelector />
          <Link
            to="/profile"
            className={styles.profileNameLink}
            aria-label={t('nav.profile')}
          >
            {user?.firstName} {user?.lastName}
          </Link>
          <button onClick={logout} className={styles.logout}>
            {t('nav.logout')}
          </button>
        </nav>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
