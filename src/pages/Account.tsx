import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import styles from './Account.module.css';

interface Transaction {
  id: string;
  amount: number;
  type: 'purchase' | 'search' | 'trial' | 'refund';
  description: string;
  createdAt: string;
}

export default function Account() {
  const { user, logout } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/billing/transactions')
      .then(res => setTransactions(res.data.transactions))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const typeColor = (type: string) => {
    if (type === 'purchase') return styles.typeGreen;
    if (type === 'trial') return styles.typeBlue;
    if (type === 'search') return styles.typeRed;
    return styles.typeDim;
  };

  const typeLabel = (type: string) => ({
    purchase: 'Purchase',
    search: 'Search used',
    trial: 'Free trial',
    refund: 'Refund',
  }[type] || type);

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.content}>

        {/* Profile card */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Account</h2>
          <div className={styles.profileCard}>
            <div className={styles.avatar}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className={styles.profileInfo}>
              <div className={styles.profileName}>{user?.name}</div>
              <div className={styles.profileEmail}>{user?.email}</div>
              <div className={styles.profileMeta}>
                Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : '—'}
              </div>
            </div>
            <div className={styles.profileStats}>
              <div className={styles.profileStat}>
                <span className={styles.statVal}>{user?.credits}</span>
                <span className={styles.statKey}>Credits left</span>
              </div>
              <div className={styles.profileStat}>
                <span className={styles.statVal}>{user?.totalSearches}</span>
                <span className={styles.statKey}>Total searches</span>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <Link to="/pricing" className="btn btn-primary btn-sm">Buy more credits</Link>
            <button onClick={logout} className="btn btn-ghost btn-sm">Log out</button>
          </div>
        </div>

        {/* Transaction history */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Credit history</h2>

          {loading && (
            <div className={styles.loading}>
              <div className={styles.spinner} />
              Loading transactions...
            </div>
          )}

          {!loading && transactions.length === 0 && (
            <div className={styles.empty}>No transactions yet.</div>
          )}

          {!loading && transactions.length > 0 && (
            <div className={styles.txnList}>
              {transactions.map(txn => (
                <div key={txn.id} className={styles.txn}>
                  <div className={styles.txnLeft}>
                    <span className={`${styles.txnType} ${typeColor(txn.type)}`}>{typeLabel(txn.type)}</span>
                    <span className={styles.txnDesc}>{txn.description}</span>
                  </div>
                  <div className={styles.txnRight}>
                    <span className={`${styles.txnAmount} ${txn.amount > 0 ? styles.positive : styles.negative}`}>
                      {txn.amount > 0 ? '+' : ''}{txn.amount}
                    </span>
                    <span className={styles.txnDate}>{formatDate(txn.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Danger zone */}
        <div className={styles.section}>
          <h2 className={`${styles.sectionTitle} ${styles.danger}`}>Danger zone</h2>
          <div className={styles.dangerCard}>
            <div>
              <div className={styles.dangerTitle}>Delete account</div>
              <div className={styles.dangerDesc}>Permanently delete your account and all data. This cannot be undone.</div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              style={{ borderColor: 'rgba(255,92,92,0.3)', color: 'var(--danger)', flexShrink: 0 }}
              onClick={() => alert('To delete your account, email us at support@leadhunt.io')}
            >
              Delete account
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
