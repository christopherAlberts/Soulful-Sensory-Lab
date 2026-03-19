import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api, apiBlob } from '../api/client';
import styles from './Report.module.css';

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
};


interface CategoryScores {
  seekingNormalized: number;
  avoidanceNormalized: number;
  interpretation: string;
}

interface TherapistNote {
  id: string;
  content: string;
  createdAt: string;
}

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<{
    id: string;
    patientName: string;
    createdAt: string;
    scores: { categories: Record<string, CategoryScores> };
    therapistNotes?: TherapistNote[];
    followUpResponses?: { questionText: string; followUpText: string }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [pdfLoading, setPdfLoading] = useState<'view' | 'download' | null>(null);

  const loadReport = () => {
    if (!id) return;
    setError(null);
    api<typeof report>(`/reports/${id}`)
      .then(setReport)
      .catch((err) => setError(err.message || 'Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    loadReport();
  }, [id]);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newNote.trim()) return;
    setAddingNote(true);
    try {
      await api(`/reports/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ content: newNote.trim() }),
      });
      setNewNote('');
      loadReport();
    } catch (err: any) {
      setError(err.message || 'Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  const viewPDF = async () => {
    if (!id) return;
    setPdfLoading('view');
    try {
      const blob = await apiBlob(`/reports/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError('Failed to load PDF');
    } finally {
      setPdfLoading(null);
    }
  };

  const downloadPDF = async () => {
    if (!id) return;
    setPdfLoading('download');
    try {
      const blob = await apiBlob(`/reports/${id}/pdf`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soulful-sensory-report-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to download PDF');
    } finally {
      setPdfLoading(null);
    }
  };

  if (loading && !report) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>Loading report...</div>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className={styles.page}>
        <div className={styles.error}>{error}</div>
      </div>
    );
  }

  if (!report) return null;

  const canAddNotes = user?.role === 'THERAPIST' || user?.role === 'ADMIN';

  const categories = Object.keys(report.scores.categories);
  const radarData = categories.map((cat) => ({
    category: CATEGORY_LABELS[cat] || cat,
    seeking: report.scores.categories[cat].seekingNormalized,
    avoidance: report.scores.categories[cat].avoidanceNormalized,
    fullMark: 100,
  }));

  const barData = categories.map((cat) => ({
    name: CATEGORY_LABELS[cat] || cat,
    Seeking: report.scores.categories[cat].seekingNormalized,
    Avoidance: report.scores.categories[cat].avoidanceNormalized,
  }));

  const interpCounts = categories.reduce<Record<string, number>>((acc, cat) => {
    const i = report.scores.categories[cat].interpretation;
    acc[i] = (acc[i] || 0) + 1;
    return acc;
  }, {});
  const primaryInterpretation = Object.entries(interpCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div>
            <h1>Sensory Profile Report</h1>
            <p className={styles.headerMeta}>{report.patientName} • {new Date(report.createdAt).toLocaleDateString()}</p>
          </div>
          <div className={styles.headerActions}>
            <button onClick={viewPDF} className={styles.viewPdfBtn} disabled={!!pdfLoading}>
              {pdfLoading === 'view' ? 'Opening...' : 'View PDF'}
            </button>
            <button onClick={downloadPDF} className={styles.downloadBtn} disabled={!!pdfLoading}>
              {pdfLoading === 'download' ? 'Downloading...' : 'Download PDF'}
            </button>
          </div>
        </div>
      </div>

      <section className={styles.summaryCard}>
        <h2>Profile Summary</h2>
        <p className={styles.summaryInterpretation}>{primaryInterpretation}</p>
        <p className={styles.summaryHint}>This report shows sensory seeking and avoidance patterns across seven sensory systems.</p>
      </section>

      <div className={styles.chartsGrid}>
        <section className={styles.section}>
          <h2>Radar Chart</h2>
        <div className={styles.chart}>
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={radarData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="category" tick={{ fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} />
              <Radar
                name="Seeking"
                dataKey="seeking"
                stroke="#7dd3a0"
                fill="#7dd3a0"
                fillOpacity={0.4}
              />
              <Radar
                name="Avoidance"
                dataKey="avoidance"
                stroke="#5cb85c"
                fill="#5cb85c"
                fillOpacity={0.3}
              />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </div>
        </section>

        <section className={styles.section}>
          <h2>Seeking vs Avoidance by Category</h2>
        <div className={styles.chart}>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barData} layout="vertical" margin={{ left: 80 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 100]} />
              <YAxis type="category" dataKey="name" width={70} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Seeking" fill="#7dd3a0" radius={[0, 4, 4, 0]} />
              <Bar dataKey="Avoidance" fill="#5cb85c" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        </section>
      </div>

      {report.followUpResponses && report.followUpResponses.length > 0 && (
        <section className={styles.section}>
          <h2>Additional Context (Patient Comments)</h2>
          <div className={styles.followUpList}>
            {report.followUpResponses.map((r, i) => (
              <div key={i} className={styles.followUpItem}>
                <p className={styles.followUpQuestion}>{r.questionText}</p>
                <p className={styles.followUpText}>{r.followUpText}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={styles.section}>
        <h2>Category Breakdown</h2>
        <div className={styles.breakdown}>
          {categories.map((cat) => (
            <div key={cat} className={styles.categoryCard}>
              <h3>{CATEGORY_LABELS[cat] || cat}</h3>
              <p className={styles.interpretation}>{report.scores.categories[cat].interpretation}</p>
              <div className={styles.scores}>
                <span>Seeking: {report.scores.categories[cat].seekingNormalized}%</span>
                <span>Avoidance: {report.scores.categories[cat].avoidanceNormalized}%</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {(report.therapistNotes?.length || canAddNotes) && (
        <section className={styles.section}>
          <h2>Therapist Notes</h2>
          {report.therapistNotes && report.therapistNotes.length > 0 && (
            <div className={styles.notesList}>
              {report.therapistNotes.map((n) => (
                <div key={n.id} className={styles.noteItem}>
                  <p>{n.content}</p>
                  <span className={styles.noteDate}>{new Date(n.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
          {canAddNotes && (
            <form onSubmit={addNote} className={styles.noteForm}>
              <textarea
                placeholder="Add a note..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                rows={3}
                className={styles.noteInput}
              />
              <button type="submit" disabled={addingNote || !newNote.trim()}>
                {addingNote ? 'Adding...' : 'Add Note'}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
