import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('payment') === 'success') {
      // Poll a couple of times to catch the webhook fulfillment
      setTimeout(() => refreshUser(), 1500);
      setTimeout(() => refreshUser(), 4000);
    }
  }, []);

  const paymentSuccess = searchParams.get('payment') === 'success';
  const newCredits = searchParams.get('credits');

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.content}>

        {paymentSuccess && (
          <div className={styles.successBanner}>
            🎉 Payment successful — {newCredits} credits added to your account!
          </div>
        )}

        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Hey, {user?.name?.split(' ')[0]} 👋</h1>
            <p className={styles.sub}>Ready to find some leads?</p>
          </div>
        </div>

        {/* Stats */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span className={styles.statNum} style={{ color: 'var(--accent)' }}>
              {user?.credits ?? 0}
            </span>
            <span className={styles.statLabel}>Credits remaining</span>
            <Link to="/pricing" className={styles.statAction}>Top up →</Link>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statNum}>{user?.totalSearches ?? 0}</span>
            <span className={styles.statLabel}>Total searches run</span>
            <Link to="/history" className={styles.statAction}>View history →</Link>
          </div>
          <div className={styles.statCard}>
            <span className={styles.statNum}>
              {user?.totalSearches ? (user.totalSearches * 10).toLocaleString() : '0'}
            </span>
            <span className={styles.statLabel}>Leads generated</span>
            <Link to="/search" className={styles.statAction}>Search again →</Link>
          </div>
        </div>

        {/* Quick actions */}
        <div className={styles.actionsTitle}>Quick actions</div>
        <div className={styles.actions}>
          {[
            {
              to: '/search',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              ),
              title: 'New search',
              desc: 'Find businesses anywhere on Earth',
              accent: true,
            },
            {
              to: '/history',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                </svg>
              ),
              title: 'Search history',
              desc: 'Re-download any past lead export',
              accent: false,
            },
            {
              to: '/pricing',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23"/>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                </svg>
              ),
              title: 'Buy credits',
              desc: '50, 200, or 700 credit packs — no expiry',
              accent: false,
            },
            {
              to: '/account',
              icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              ),
              title: 'Account',
              desc: 'Credit history, profile, settings',
              accent: false,
            },
          ].map(action => (
            <div
              key={action.to}
              className={`${styles.actionCard} ${action.accent ? styles.actionCardAccent : ''}`}
              onClick={() => navigate(action.to)}
            >
              <div className={styles.actionIcon}>{action.icon}</div>
              <div className={styles.actionBody}>
                <h3>{action.title}</h3>
                <p>{action.desc}</p>
              </div>
              <span className={styles.actionArrow}>→</span>
            </div>
          ))}
        </div>

        {/* Low credits warning */}
        {user && user.credits === 0 && (
          <div className={styles.outOfCredits}>
            <div>
              <strong>You're out of credits</strong>
              <p>Purchase a pack to continue searching for leads.</p>
            </div>
            <Link to="/pricing" className="btn btn-primary btn-sm">Buy credits</Link>
          </div>
        )}

      </div>
    </div>
  );
}
