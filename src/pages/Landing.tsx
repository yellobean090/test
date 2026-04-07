import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import styles from './Landing.module.css';

const DEMO_RESULTS = [
  { name: 'Apex CrossFit', address: '142 Shoreditch High St, London, UK', phone: '+44 20 7123 4567', website: 'apexcrossfit.co.uk', instagram: '@apexcrossfit', contact_method: 'Email' },
  { name: 'Iron District Gym', address: '890 Market St, San Francisco, CA', phone: '+1 415 555 0192', website: 'irondistrict.com', instagram: '@irondistrict', contact_method: 'Instagram DM' },
  { name: 'Studio Physique', address: '34 Rue de Rivoli, Paris, France', phone: '+33 1 42 86 01 01', website: 'N/A', instagram: '@studiophysique', contact_method: 'Instagram DM' },
  { name: 'FitLab Dubai', address: 'JBR Walk, Dubai Marina, UAE', phone: '+971 4 555 0123', website: 'fitlabdxb.com', instagram: '@fitlabdxb', contact_method: 'WhatsApp' },
];

const STATS = [
  { num: '190+', label: 'Countries supported' },
  { num: '2M+', label: 'Businesses indexed' },
  { num: '30s', label: 'Average search time' },
];

export default function Landing() {
  return (
    <div className={styles.page}>
      <Navbar />

      {/* Hero */}
      <section className={styles.hero}>
        {/* Subtle grid background */}
        <div className={styles.heroBg} />
        <div className={styles.heroInner}>
          <div className={`${styles.pill} fade-up`}>
            <span className="badge badge-accent">NEW</span>
            <span>AI-powered lead discovery for freelancers worldwide</span>
          </div>
          <h1 className={`${styles.heroTitle} fade-up-2`}>
            Find any business.<br />
            <span className={styles.accentText}>Anywhere on Earth.</span>
          </h1>
          <p className={`${styles.heroSub} fade-up-3`}>
            Type a city and a niche. LeadHunt searches the entire web and returns phone numbers,
            emails, websites, and social profiles — ready to export and pitch.
          </p>
          <div className={`${styles.heroCtas} fade-up-3`}>
            <Link to="/register" className="btn btn-primary">Start free — 3 searches included</Link>
            <Link to="/pricing" className="btn btn-ghost">View pricing</Link>
          </div>
          <p className={styles.heroNote}>No card required · Credits never expire · Works in 190+ countries</p>
        </div>

        {/* Stats bar */}
        <div className={styles.statsBar}>
          {STATS.map(s => (
            <div key={s.num} className={styles.statItem}>
              <span className={`${styles.statNum} mono`}>{s.num}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Demo table */}
      <section className={styles.demo}>
        <div className={styles.demoInner}>
          <div className={styles.demoBar}>
            <div className={styles.demoBarDots}>
              <span /><span /><span />
            </div>
            <span className={`mono ${styles.demoBarCmd}`}>
              leadhunt — gyms — London, San Francisco, Paris, Dubai
            </span>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {['Business', 'Location', 'Phone', 'Website', 'Instagram', 'Best contact'].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DEMO_RESULTS.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.name}</strong></td>
                    <td className={styles.loc}>{r.address}</td>
                    <td className={`mono ${styles.phone}`}>{r.phone}</td>
                    <td className={r.website !== 'N/A' ? styles.yes : styles.na}>{r.website !== 'N/A' ? r.website : '—'}</td>
                    <td className={styles.ig}>{r.instagram}</td>
                    <td><span className="badge badge-accent">{r.contact_method}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.tableFooter}>
            <span>4 businesses · 4 countries · 1 credit used</span>
            <span className={styles.exportHint}>Export CSV ↓</span>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className={styles.how}>
        <div className={styles.howInner}>
          <p className={styles.sectionEyebrow}>How it works</p>
          <h2 className={styles.sectionTitle}>From idea to inbox in 30 seconds</h2>
          <div className={styles.steps}>
            {[
              {
                n: '01',
                title: 'Pick your target',
                desc: 'Enter any city, state, or country — and any niche. Tokyo gyms. Dubai law firms. Berlin cafes. Anywhere.',
              },
              {
                n: '02',
                title: 'AI does the research',
                desc: 'We search the live web, directories, Google Maps, and social platforms to build a complete lead profile.',
              },
              {
                n: '03',
                title: 'Export and pitch',
                desc: 'Download clean CSV or Excel. Import to your CRM, Notion, or Google Sheets. Start outreach.',
              },
            ].map(s => (
              <div key={s.n} className={styles.step}>
                <span className={`mono ${styles.stepN}`}>{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className={styles.audience}>
        <div className={styles.audienceInner}>
          <p className={styles.sectionEyebrow}>Who uses LeadHunt</p>
          <h2 className={styles.sectionTitle}>Built for freelancers who prospect</h2>
          <div className={styles.personas}>
            {[
              { role: 'Web designers', desc: 'Find local businesses with no website or a terrible one — your ideal pitch.' },
              { role: 'Copywriters', desc: 'Build niche lead lists for cold email campaigns with verified contact details.' },
              { role: 'Social media managers', desc: 'Spot businesses with weak social presence and offer your services.' },
              { role: 'SEO consultants', desc: 'Find businesses ranking poorly locally — they need you before they know it.' },
              { role: 'Ad agencies', desc: 'Build targeted prospect lists for outbound sales across any vertical.' },
              { role: 'Sales reps', desc: 'Generate warm leads faster than manual research by 10x.' },
            ].map(p => (
              <div key={p.role} className={styles.persona}>
                <h3>{p.role}</h3>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={styles.cta}>
        <div className={styles.ctaInner}>
          <h2>Ready to find your next 10 clients?</h2>
          <p>Start with 3 free searches. No card, no commitment.</p>
          <Link to="/register" className="btn btn-primary">Get started free</Link>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} LeadHunt</span>
        <div className={styles.footerLinks}>
          <Link to="/pricing">Pricing</Link>
          <Link to="/login">Log in</Link>
        </div>
      </footer>
    </div>
  );
}
