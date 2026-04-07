import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import styles from './History.module.css';

interface HistoryItem {
  id: string;
  location: string;
  niche: string;
  count: number;
  creditsCost: number;
  createdAt: string;
}

interface SearchDetail {
  id: string;
  location: string;
  niche: string;
  results: any[];
  createdAt: string;
}

export default function History() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SearchDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<string | null>(null);

  useEffect(() => {
    api.get('/api/search/history')
      .then(res => setHistory(res.data.history))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const loadDetail = async (id: string) => {
    if (selected?.id === id) { setSelected(null); return; }
    setLoadingDetail(id);
    try {
      const res = await api.get(`/api/search/${id}`);
      setSelected(res.data.search);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetail(null);
    }
  };

  const exportCSV = (search: SearchDetail) => {
    const headers = ['#', 'Business Name', 'Address', 'Phone', 'Website', 'Email', 'Instagram', 'Facebook', 'Contact Method'];
    const rows = search.results.map((r: any, i: number) =>
      [i + 1, r.name, r.address, r.phone, r.website, r.email, r.instagram, r.facebook, r.contact_method]
        .map(v => `"${String(v || 'N/A').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `leads_${search.niche}_${search.location}_${search.createdAt.slice(0, 10)}.csv`.replace(/\s+/g, '_');
    a.click();
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.content}>
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Search history</h1>
            <p className={styles.sub}>Re-export any past search anytime</p>
          </div>
          <Link to="/search" className="btn btn-primary btn-sm">+ New search</Link>
        </div>

        {loading && (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <span>Loading history...</span>
          </div>
        )}

        {!loading && history.length === 0 && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <h3>No searches yet</h3>
            <p>Your search history will appear here.</p>
            <Link to="/search" className="btn btn-primary btn-sm" style={{ marginTop: 16 }}>Run your first search</Link>
          </div>
        )}

        {!loading && history.length > 0 && (
          <div className={styles.list}>
            {history.map((item) => (
              <div key={item.id} className={styles.item}>
                <div className={styles.itemMain} onClick={() => loadDetail(item.id)}>
                  <div className={styles.itemLeft}>
                    <div className={styles.itemTitle}>
                      <span className={styles.niche}>{item.niche}</span>
                      <span className={styles.inText}>in</span>
                      <span className={styles.location}>{item.location}</span>
                    </div>
                    <div className={styles.itemMeta}>
                      <span className="mono">{item.count} leads</span>
                      <span className={styles.dot}>·</span>
                      <span>{item.creditsCost} credit used</span>
                      <span className={styles.dot}>·</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </div>
                  <div className={styles.itemActions}>
                    {loadingDetail === item.id ? (
                      <span className={styles.spinnerSm} />
                    ) : (
                      <span className={styles.expandArrow}>
                        {selected?.id === item.id ? '▲' : '▼'}
                      </span>
                    )}
                  </div>
                </div>

                {selected?.id === item.id && (
                  <div className={styles.detail}>
                    <div className={styles.detailHeader}>
                      <span className={styles.detailCount}>{selected.results.length} businesses</span>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => exportCSV(selected)}>Export CSV</button>
                      </div>
                    </div>
                    <div className={styles.detailTableWrap}>
                      <table className={styles.detailTable}>
                        <thead>
                          <tr>
                            <th>#</th><th>Business</th><th>Phone</th><th>Website</th><th>Email</th><th>Instagram</th><th>Contact</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selected.results.map((r: any, i: number) => (
                            <tr key={i}>
                              <td className="mono" style={{ color: 'var(--text3)', fontSize: 12 }}>{i + 1}</td>
                              <td><strong style={{ fontSize: 13 }}>{r.name}</strong><div style={{ fontSize: 11, color: 'var(--text2)' }}>{r.address}</div></td>
                              <td className="mono" style={{ fontSize: 12 }}>{r.phone || '—'}</td>
                              <td style={{ fontSize: 12 }}>{r.website && r.website !== 'N/A' ? <a href={r.website} target="_blank" rel="noopener" style={{ color: 'var(--accent)' }}>Visit ↗</a> : <span style={{ color: 'var(--text3)' }}>—</span>}</td>
                              <td style={{ fontSize: 12, color: r.email && r.email !== 'N/A' ? 'var(--text)' : 'var(--text3)' }}>{r.email || '—'}</td>
                              <td style={{ fontSize: 12, color: 'var(--accent)' }}>{r.instagram || '—'}</td>
                              <td><span className={styles.badge}>{r.contact_method || '—'}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
