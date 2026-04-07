import { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import Globe, { type GlobeHandle, geocodeLocation } from '../components/Globe';
import styles from './Search.module.css';

interface Business {
  name: string;
  address: string;
  phone: string;
  website: string;
  email: string;
  instagram: string;
  facebook: string;
  contact_method: string;
}

type GlobeStatus = 'idle' | 'geocoding' | 'zooming' | 'ready';

const LOADER_MSGS = [
  'Scanning directories worldwide...',
  'Extracting contact details...',
  'Verifying social profiles...',
  'Building your lead list...',
];

export default function Search() {
  const { user, refreshUser } = useAuth();
  const globeRef = useRef<GlobeHandle>(null);

  const [location, setLocation] = useState('');
  const [niche, setNiche] = useState('');
  const [count, setCount] = useState('10');
  const [focus, setFocus] = useState('all');
  const [searching, setSearching] = useState(false);
  const [loaderMsg, setLoaderMsg] = useState(0);
  const [results, setResults] = useState<Business[]>([]);
  const [error, setError] = useState('');
  const [creditsRemaining, setCreditsRemaining] = useState<number | null>(null);
  const [lastSearch, setLastSearch] = useState<{ location: string; niche: string } | null>(null);
  const [globeStatus, setGlobeStatus] = useState<GlobeStatus>('idle');
  const [locationLabel, setLocationLabel] = useState('');

  const geocodeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastGeocoded = useRef('');

  const triggerGlobeZoom = useCallback(async (loc: string) => {
    if (!loc.trim() || loc === lastGeocoded.current) return;
    lastGeocoded.current = loc;
    setGlobeStatus('geocoding');
    const result = await geocodeLocation(loc);
    if (result) {
      setGlobeStatus('zooming');
      setLocationLabel(result.display.split(',').slice(0, 2).join(', '));
      globeRef.current?.zoomToLocation(result.lat, result.lng, result.display);
      setTimeout(() => setGlobeStatus('ready'), 2200);
    } else {
      setGlobeStatus('idle');
    }
  }, []);

  const handleLocationChange = (val: string) => {
    setLocation(val);
    if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
    if (val.length > 2) {
      geocodeTimer.current = setTimeout(() => triggerGlobeZoom(val), 900);
    } else {
      globeRef.current?.resetView();
      setGlobeStatus('idle');
      setLocationLabel('');
      lastGeocoded.current = '';
    }
  };

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim() || !niche.trim()) return;
    setError('');
    setResults([]);
    setSearching(true);
    setLoaderMsg(0);
    const interval = setInterval(() => setLoaderMsg(p => (p + 1) % LOADER_MSGS.length), 2800);
    if (globeStatus === 'idle') triggerGlobeZoom(location);
    try {
      const res = await api.post('/api/search', { location, niche, count: parseInt(count), focus });
      setResults(res.data.results);
      setCreditsRemaining(res.data.creditsRemaining);
      setLastSearch({ location, niche });
      await refreshUser();
    } catch (err: any) {
      if (err.response?.status === 402) setError('Out of credits.');
      else setError(err.response?.data?.error || 'Search failed. Please try again.');
    } finally {
      clearInterval(interval);
      setSearching(false);
    }
  };

  const exportCSV = () => {
    if (!results.length) return;
    const headers = ['#', 'Business Name', 'Address', 'Phone', 'Website', 'Email', 'Instagram', 'Facebook', 'Contact Method'];
    const rows = results.map((r, i) =>
      [i + 1, r.name, r.address, r.phone, r.website, r.email, r.instagram, r.facebook, r.contact_method]
        .map(v => `"${String(v || 'N/A').replace(/"/g, '""')}"`)
        .join(',')
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' }));
    a.download = `leads_${niche}_${location}_${new Date().toISOString().slice(0, 10)}.csv`.replace(/\s+/g, '_');
    a.click();
  };

  const exportExcel = () => {
    if (!results.length) return;
    const rows = results.map((r, i) => [i + 1, r.name, r.address, r.phone, r.website, r.email, r.instagram, r.facebook, r.contact_method]);
    const headers = ['#', 'Business Name', 'Address', 'Phone', 'Website', 'Email', 'Instagram', 'Facebook', 'Contact Method'];
    let xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Leads"><Table>`;
    xml += '<Row>' + headers.map(h => `<Cell><Data ss:Type="String">${h}</Data></Cell>`).join('') + '</Row>';
    rows.forEach(row => { xml += '<Row>' + row.map(v => `<Cell><Data ss:Type="String">${String(v || 'N/A').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</Data></Cell>`).join('') + '</Row>'; });
    xml += '</Table></Worksheet></Workbook>';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.ms-excel' }));
    a.download = `leads_${niche}_${location}.xls`.replace(/\s+/g, '_');
    a.click();
  };

  const isNA = (v: string) => !v || v === 'N/A';

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.layout}>

        {/* LEFT: Globe */}
        <div className={styles.globePanel}>
          <Globe ref={globeRef} className={styles.globeCanvas} />
          <div className={styles.globeOverlay}>
            {globeStatus === 'geocoding' && (
              <div className={styles.globeStatus}><span className={styles.statusDot} />Locating...</div>
            )}
            {globeStatus === 'zooming' && (
              <div className={styles.globeStatus}><span className={styles.statusDotGreen} />Zooming in</div>
            )}
            {globeStatus === 'ready' && locationLabel && (
              <div className={styles.globePin}>
                <span className={styles.pinIcon} />
                <span>{locationLabel}</span>
              </div>
            )}
            {globeStatus === 'idle' && (
              <div className={styles.globeIdle}>Type a location to explore</div>
            )}
          </div>
        </div>

        {/* RIGHT: Form */}
        <div className={styles.searchPanel}>
          <div className={styles.searchHeader}>
            <h1 className={styles.title}>Find leads anywhere</h1>
            <div className={styles.creditPill}>
              <span className={styles.creditNum}>{user?.credits ?? 0}</span>
              <span className={styles.creditLabel}>credits</span>
              {user && user.credits < 5 && (
                <Link to="/pricing" className={styles.topUpLink}>Top up →</Link>
              )}
            </div>
          </div>
          <p className={styles.subtitle}>Search any city, any niche, any country on Earth.</p>

          <form onSubmit={runSearch} className={styles.form}>
            <div className={styles.field}>
              <label>Location</label>
              <div className={styles.inputWrap}>
                <input
                  value={location}
                  onChange={e => handleLocationChange(e.target.value)}
                  placeholder="e.g. Austin TX, Tokyo, Lagos, Dubai..."
                  required autoComplete="off"
                />
                {globeStatus === 'geocoding' && <span className={styles.inputSpinner} />}
                {globeStatus === 'ready' && <span className={styles.inputCheck}>✓</span>}
              </div>
            </div>

            <div className={styles.field}>
              <label>Business type / niche</label>
              <input
                value={niche}
                onChange={e => setNiche(e.target.value)}
                placeholder="gym, cafe, law firm, dental clinic..."
                required
              />
            </div>

            <div className={styles.row2}>
              <div className={styles.field}>
                <label>Number of leads</label>
                <select value={count} onChange={e => setCount(e.target.value)}>
                  <option value="5">5 leads</option>
                  <option value="10">10 leads</option>
                  <option value="15">15 leads</option>
                  <option value="20">20 leads</option>
                </select>
              </div>
              <div className={styles.field}>
                <label>Prioritize</label>
                <select value={focus} onChange={e => setFocus(e.target.value)}>
                  <option value="all">All details</option>
                  <option value="contact">Phone &amp; email first</option>
                  <option value="social">Social media first</option>
                  <option value="website">Website first</option>
                </select>
              </div>
            </div>

            {error && (
              <div className={styles.error}>
                {error}
                {error.includes('credits') && <Link to="/pricing" className={styles.errorLink}>Buy credits →</Link>}
              </div>
            )}

            <button type="submit" className={`btn btn-primary ${styles.searchBtn}`} disabled={searching || !(user?.credits)}>
              {searching ? <><span className={styles.btnSpinner} />Searching...</> : 'Search — 1 credit'}
            </button>
          </form>

          {searching && (
            <div className={styles.loader}>
              <div className={styles.loaderBar}><div className={styles.loaderFill} /></div>
              <p className={`mono ${styles.loaderMsg}`}>{LOADER_MSGS[loaderMsg]}</p>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {results.length > 0 && !searching && (
        <div className={styles.resultsSection}>
          <div className={styles.resultsHeader}>
            <div>
              <span className={styles.resultsTitle}>{results.length} businesses found</span>
              <span className={styles.resultsMeta}> · {lastSearch?.niche} in {lastSearch?.location} · {creditsRemaining} credits remaining</span>
            </div>
            <div className={styles.exportRow}>
              <button onClick={exportCSV} className="btn btn-ghost btn-sm">↓ CSV</button>
              <button onClick={exportExcel} className="btn btn-ghost btn-sm">↓ Excel</button>
            </div>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>#</th><th>Business</th><th>Address</th><th>Phone</th>
                  <th>Website</th><th>Email</th><th>Instagram</th><th>Facebook</th><th>Contact via</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i}>
                    <td className={`mono ${styles.rowNum}`}>{i + 1}</td>
                    <td><strong>{r.name}</strong></td>
                    <td className={styles.addr}>{r.address}</td>
                    <td className="mono">{isNA(r.phone) ? <span className={styles.na}>—</span> : <a href={`tel:${r.phone}`}>{r.phone}</a>}</td>
                    <td>{isNA(r.website) ? <span className={styles.na}>—</span> : <a href={r.website} target="_blank" rel="noopener" className={styles.link}>Visit ↗</a>}</td>
                    <td>{isNA(r.email) ? <span className={styles.na}>—</span> : <a href={`mailto:${r.email}`} className={styles.link}>{r.email}</a>}</td>
                    <td>{isNA(r.instagram) ? <span className={styles.na}>—</span> : <a href={r.instagram.startsWith('http') ? r.instagram : `https://instagram.com/${r.instagram.replace('@','')}`} target="_blank" rel="noopener" className={styles.link}>{r.instagram}</a>}</td>
                    <td>{isNA(r.facebook) ? <span className={styles.na}>—</span> : <a href={r.facebook} target="_blank" rel="noopener" className={styles.link}>Page ↗</a>}</td>
                    <td><span className={styles.badge}>{r.contact_method}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.disclaimer}>AI-sourced data. Verify before outreach.</p>
        </div>
      )}
    </div>
  );
}
