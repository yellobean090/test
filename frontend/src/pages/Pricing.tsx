import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import styles from './Pricing.module.css';

const PACKS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 9,
    credits: 50,
    perCredit: '0.18',
    desc: 'Perfect for testing the waters',
    features: ['50 searches', 'CSV + Excel export', 'Full contact details', 'No expiry'],
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    price: 29,
    credits: 200,
    perCredit: '0.15',
    desc: 'For active freelancers prospecting weekly',
    features: ['200 searches', 'CSV + Excel export', 'Full contact details', 'No expiry', 'Priority support'],
    popular: true,
  },
  {
    id: 'agency',
    name: 'Agency',
    price: 79,
    credits: 700,
    perCredit: '0.11',
    desc: 'For teams and heavy prospectors',
    features: ['700 searches', 'CSV + Excel export', 'Full contact details', 'No expiry', 'Priority support', 'API access (coming soon)'],
    popular: false,
  },
];

export default function Pricing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const handleBuy = async (packId: string) => {
    if (!user) {
      navigate('/register');
      return;
    }
    setLoading(packId);
    try {
      const res = await api.post('/api/billing/checkout', { pack: packId });
      window.location.href = res.data.url;
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to start checkout. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.content}>
        <div className={styles.header}>
          <span className="badge badge-accent">CREDITS</span>
          <h1 className={styles.title}>Pay for what you use</h1>
          <p className={styles.sub}>
            Buy credits once. Use them anytime. They never expire.
            <br />1 credit = 1 search = up to 20 business leads.
          </p>
        </div>

        <div className={styles.packs}>
          {PACKS.map((pack) => (
            <div key={pack.id} className={`${styles.pack} ${pack.popular ? styles.popular : ''}`}>
              {pack.popular && <div className={styles.popularBadge}>Most popular</div>}
              <div className={styles.packHeader}>
                <h2 className={styles.packName}>{pack.name}</h2>
                <p className={styles.packDesc}>{pack.desc}</p>
              </div>
              <div className={styles.packPrice}>
                <span className={styles.priceNum}>${pack.price}</span>
                <span className={styles.priceNote}>one-time · no subscription</span>
              </div>
              <div className={styles.creditsLine}>
                <span className={styles.creditsNum}>{pack.credits}</span>
                <span className={styles.creditsLabel}>credits</span>
                <span className={styles.perCredit}>${pack.perCredit} each</span>
              </div>
              <ul className={styles.features}>
                {pack.features.map((f) => (
                  <li key={f}>
                    <span className={styles.check}>✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button
                className={`btn ${pack.popular ? 'btn-primary' : 'btn-ghost'}`}
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => handleBuy(pack.id)}
                disabled={loading === pack.id}
              >
                {loading === pack.id ? 'Redirecting...' : user ? `Buy ${pack.name}` : 'Sign up to buy'}
              </button>
            </div>
          ))}
        </div>

        {/* Free trial note */}
        <div className={styles.trialNote}>
          <span>🎁</span>
          <div>
            <strong>Start with 3 free searches</strong>
            <p>Every new account gets 3 credits free — no card required. Try it before you buy.</p>
          </div>
          {!user && (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/register')}>
              Try free →
            </button>
          )}
        </div>

        {/* FAQ */}
        <div className={styles.faq}>
          <h2 className={styles.faqTitle}>Frequently asked questions</h2>
          <div className={styles.faqGrid}>
            {[
              { q: 'Do credits expire?', a: 'Never. Buy once, use whenever you need them.' },
              { q: 'What counts as one search?', a: 'One search = one query (location + niche). You can get up to 20 business leads per search.' },
              { q: 'How accurate is the data?', a: 'LeadHunt uses real-time AI web search. Accuracy is high but we recommend verifying before outreach.' },
              { q: 'What file formats can I export?', a: 'CSV and Excel (.xls) — both work with Google Sheets, Excel, and most CRMs.' },
              { q: 'Can I get a refund?', a: 'Yes — within 7 days if you haven\'t used your credits. Email us.' },
              { q: 'Do you support teams?', a: 'The Agency pack is built for teams. Multi-seat sharing is coming soon.' },
            ].map((item) => (
              <div key={item.q} className={styles.faqItem}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
