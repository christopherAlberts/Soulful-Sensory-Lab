import { Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import ThemeToggle from './ThemeToggle';
import { useStaffProfileAvatarObjectUrl } from '../hooks/useStaffProfileAvatarObjectUrl';
import styles from './Layout.module.css';

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const avatarSrc = useStaffProfileAvatarObjectUrl(user);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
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
          <ThemeToggle />
          <Link
            to="/profile"
            className={styles.profileNameLink}
            aria-label={t('nav.profile')}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt=""
                className={styles.navAvatar}
                width={36}
                height={36}
              />
            ) : null}
            <span className={styles.profileNameText}>
              {user?.firstName} {user?.lastName}
            </span>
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
