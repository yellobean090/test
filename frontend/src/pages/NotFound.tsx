import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
      padding: '32px',
      textAlign: 'center',
      background: 'var(--bg)',
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text3)', letterSpacing: '0.1em' }}>404</span>
      <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--text)' }}>Page not found</h1>
      <p style={{ fontSize: 15, color: 'var(--text2)' }}>The page you're looking for doesn't exist.</p>
      <Link
        to={user ? '/dashboard' : '/'}
        className="btn btn-primary"
        style={{ marginTop: 8 }}
      >
        {user ? 'Back to dashboard' : 'Back to home'}
      </Link>
    </div>
  );
}
