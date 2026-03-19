import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import styles from './Dashboard.module.css';

interface Report {
  id: string;
  createdAt: string;
  scoresJson: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [codes, setCodes] = useState<{ id: string; code: string; usedAt: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'PATIENT') return;
    Promise.all([
      api<Report[]>('/reports'),
      api<{ id: string; code: string; usedAt: string | null }[]>('/codes/my'),
    ])
      .then(([r, c]) => {
        setReports(r);
        setCodes(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (user?.role !== 'PATIENT') {
    if (user?.role === 'THERAPIST') return (window.location.href = '/therapist');
    if (user?.role === 'ADMIN') return (window.location.href = '/admin');
    return null;
  }

  const paymentSuccess = new URLSearchParams(window.location.search).get('payment') === 'success';

  return (
    <div className={styles.dashboard}>
      <h1>Welcome, {user?.firstName}</h1>
      {paymentSuccess && (
        <div className={styles.success}>
          Payment successful! Your access code(s) have been sent to your email.
        </div>
      )}
      <section className={styles.section}>
        <h2>Your Reports</h2>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : reports.length === 0 ? (
          <p className={styles.empty}>
            No reports yet. <Link to="/purchase">Purchase an access code</Link> to take the questionnaire.
          </p>
        ) : (
          <div className={styles.reportList}>
            {reports.map((r) => (
              <div key={r.id} className={styles.reportCard}>
                <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                <Link to={`/report/${r.id}`} className={styles.btn}>
                  View Report
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className={styles.section}>
        <h2>Your Access Codes</h2>
        {codes.length === 0 ? (
          <p className={styles.empty}>
            No codes. <Link to="/purchase">Purchase</Link> or redeem a code below.
          </p>
        ) : (
          <div className={styles.codeList}>
            {codes.map((c) => (
              <div key={c.id} className={styles.codeCard}>
                <code>{c.code}</code>
                <span>{c.usedAt ? 'Used' : 'Available'}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
