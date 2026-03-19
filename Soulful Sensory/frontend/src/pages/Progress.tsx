import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import styles from './Progress.module.css';

interface HistoryItem {
  id: string;
  createdAt: string;
  dominantQuadrant: string;
  compositeMentalHealthIndex: number | null;
  clinicalPriority: number | null;
}

const QUADRANT_LABELS: Record<string, string> = {
  lowRegistration: 'Low Registration',
  sensationSeeking: 'Sensation Seeking',
  sensorySensitivity: 'Sensory Sensitivity',
  sensationAvoiding: 'Sensation Avoiding',
  balanced: 'Balanced',
};

export default function Progress() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const patientProfileId = searchParams.get('patientProfileId');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparison, setComparison] = useState<{
    baseline: { id: string; createdAt: string };
    current: { id: string; createdAt: string };
    patientName: string;
    comparison: Record<string, { baseline: number | string; current: number | string; change: string }>;
  } | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);

  useEffect(() => {
    if (user?.role !== 'PATIENT' && user?.role !== 'THERAPIST') return;
    const url = patientProfileId ? `/reports/history?patientProfileId=${patientProfileId}` : '/reports/history';
    api<HistoryItem[]>(url)
      .then(setHistory)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user, patientProfileId]);

  const runCompare = async () => {
    if (compareIds.length !== 2) return;
    setCompareLoading(true);
    setComparison(null);
    try {
      const data = await api<typeof comparison>(`/reports/compare?ids=${compareIds.join(',')}`);
      setComparison(data);
    } catch (e) {
      console.error(e);
    } finally {
      setCompareLoading(false);
    }
  };

  const toggleCompare = (id: string) => {
    setComparison(null);
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((x) => x !== id));
    } else if (compareIds.length < 2) {
      setCompareIds([...compareIds, id].sort());
    } else {
      setCompareIds([compareIds[1], id].sort());
    }
  };

  if (user?.role !== 'PATIENT' && user?.role !== 'THERAPIST') {
    return (
      <div className={styles.page}>
        <p>Access denied.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>Loading progress...</div>
      </div>
    );
  }

  if (history.length < 2) {
    return (
      <div className={styles.page}>
        <h1>{t('progress.title')}</h1>
        <p className={styles.empty}>
          {t('progress.needTwoReports')} <Link to="/dashboard">{t('progress.backToDashboard')}</Link>
        </p>
      </div>
    );
  }

  const chartData = history.map((h) => ({
    date: new Date(h.createdAt).toLocaleDateString(undefined, { month: 'short', year: '2-digit' }),
    fullDate: new Date(h.createdAt).toLocaleDateString(),
    composite: h.compositeMentalHealthIndex ?? 0,
    priority: h.clinicalPriority ?? 0,
  }));

  return (
    <div className={styles.page}>
      <h1>{t('progress.title')}</h1>
      <p className={styles.subtitle}>{t('progress.subtitle')}</p>

      <section className={styles.card}>
        <h2>{t('progress.timeline')}</h2>
        <div className={styles.timeline}>
          {history.map((h) => (
            <div key={h.id} className={styles.timelineItem}>
              <div className={styles.timelineDot} />
              <div className={styles.timelineContent}>
                <Link to={`/report/${h.id}`} className={styles.reportLink}>
                  {new Date(h.createdAt).toLocaleDateString()}
                </Link>
                <span className={styles.quadrant}>
                  {QUADRANT_LABELS[h.dominantQuadrant] || h.dominantQuadrant}
                </span>
                {h.compositeMentalHealthIndex != null && (
                  <span className={styles.index}>Mental health: {h.compositeMentalHealthIndex}/100</span>
                )}
                <label className={styles.compareCheck}>
                  <input
                    type="checkbox"
                    checked={compareIds.includes(h.id)}
                    onChange={() => toggleCompare(h.id)}
                  />
                  {t('progress.compare')}
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {compareIds.length === 2 && (
        <section className={styles.card}>
          <h2>{t('progress.compare')}</h2>
          <p>Comparing report {compareIds[0].slice(0, 8)}... with {compareIds[1].slice(0, 8)}...</p>
          <button onClick={runCompare} disabled={compareLoading} className={styles.compareBtn}>
            {compareLoading ? t('common.loading') : t('progress.runComparison')}
          </button>
        </section>
      )}

      {comparison && (
        <section className={styles.card}>
          <h2>{t('progress.comparisonResults')}</h2>
          <p className={styles.comparisonMeta}>
            {new Date(comparison.baseline.createdAt).toLocaleDateString()} → {new Date(comparison.current.createdAt).toLocaleDateString()}
          </p>
          <div className={styles.comparisonGrid}>
            {Object.entries(comparison.comparison).map(([key, v]) => (
              <div key={key} className={styles.comparisonRow}>
                <span className={styles.comparisonKey}>{key.replace(/_/g, ' ')}</span>
                <span>{String(v.baseline)} → {String(v.current)}</span>
                <span className={styles[`change_${v.change}`] || styles.change_unchanged}>{v.change}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {history.some((h) => h.compositeMentalHealthIndex != null) && (
        <section className={styles.card}>
          <h2>{t('progress.mentalHealthOverTime')}</h2>
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="composite" stroke="#14b8a6" strokeWidth={2} name="Composite index" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <p className={styles.back}>
        <Link to="/dashboard">← {t('progress.backToDashboard')}</Link>
      </p>
    </div>
  );
}
