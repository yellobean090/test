import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const active = (path: string) => location.pathname === path ? styles.active : '';

  return (
    <nav className={styles.nav}>
      <Link to={user ? '/dashboard' : '/'} className={styles.logo}>
        <span className={styles.logoMark}>L</span>
        <span>LeadHunt</span>
      </Link>

      <div className={styles.links}>
        {user ? (
          <>
            <Link to="/search"  className={`${styles.link} ${active('/search')}`}>Search</Link>
            <Link to="/history" className={`${styles.link} ${active('/history')}`}>History</Link>
            <Link to="/pricing" className={`${styles.link} ${active('/pricing')}`}>Buy credits</Link>
            <div className={styles.creditsBadge}>
              <span className={styles.creditsNum}>{user.credits}</span>
              <span className={styles.creditsLabel}>credits</span>
            </div>
            <Link to="/account" className={styles.avatarBtn} title="Account">
              {user.name?.charAt(0).toUpperCase()}
            </Link>
          </>
        ) : (
          <>
            <Link to="/pricing"  className={styles.link}>Pricing</Link>
            <Link to="/login"    className={styles.link}>Log in</Link>
            <Link to="/register" className="btn btn-primary btn-sm">Try free</Link>
          </>
        )}
      </div>
    </nav>
  );
}
