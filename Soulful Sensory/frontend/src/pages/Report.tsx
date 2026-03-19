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

interface SentimentScores {
  depressionScore: number;
  overallMood: number;
  interpretation: string;
  moodLabel: string;
  summary: string;
}

interface SensoryQuadrantScores {
  lowRegistration: number;
  sensationSeeking: number;
  sensorySensitivity: number;
  sensationAvoiding: number;
  dominantQuadrant: string;
  interpretation: string;
}

interface AdditionalScores {
  phq9?: { total: number; interpretation: string; interpretationText: string; clinicalFlags?: string[] };
  gad7?: { total: number; interpretation: string; interpretationText: string };
  pss4?: { total: number; interpretation: string; interpretationText: string };
  who5?: { rawTotal: number; index: number; interpretation: string; interpretationText: string };
  k10?: { total: number; interpretation: string; interpretationText: string };
  cdrisc10?: { total: number; interpretation: string; interpretationText: string };
  rosenberg?: { total: number; interpretation: string; interpretationText: string };
  pcl5?: { total: number; interpretation: string; interpretationText: string; probablePtsd?: boolean };
  ace?: { total: number; interpretation: string; interpretationText: string };
  eq5d?: { dimensions: Record<string, number>; indexScore: number; interpretation: string };
  clinicalFlags?: { suicideRisk?: boolean; probablePtsd?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean };
  compositeMentalHealth?: { index: number; components: string[]; interpretation: string };
  sensoryMentalHealthCorrelation?: { insights: string[]; summary: string };
}

interface ReportRecommendations {
  executiveSummary: string;
  keyStrengths: string[];
  concerns: string[];
  treatmentSuggestions: string[];
  nextSteps: string[];
  sensoryInterventions: string[];
  prioritizedRecommendations: string[];
}

const ASSESSMENT_DISPLAY: Record<string, { label: string; format: (s: any) => string }> = {
  phq9: { label: 'PHQ-9 (Depression)', format: (s) => `Score: ${s.total} / 27` },
  gad7: { label: 'GAD-7 (Anxiety)', format: (s) => `Score: ${s.total} / 21` },
  pss4: { label: 'PSS-4 (Stress)', format: (s) => `Score: ${s.total} / 16` },
  who5: { label: 'WHO-5 (Well-being)', format: (s) => `Index: ${s.index} / 100` },
  k10: { label: 'K10 (Distress)', format: (s) => `Score: ${s.total} / 50` },
  cdrisc10: { label: 'CD-RISC-10 (Resilience)', format: (s) => `Score: ${s.total} / 40` },
  rosenberg: { label: 'Rosenberg (Self-Esteem)', format: (s) => `Score: ${s.total} / 30` },
  pcl5: { label: 'PCL-5 (PTSD)', format: (s) => `Score: ${s.total} / 80${s.probablePtsd ? ' • Probable PTSD' : ''}` },
  ace: { label: 'ACE (Trauma)', format: (s) => `Score: ${s.total} / 10` },
  eq5d: { label: 'EQ-5D-5L (Quality of Life)', format: (s) => `Index: ${s.indexScore} / 100` },
};

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [report, setReport] = useState<{
    id: string;
    patientName: string;
    createdAt: string;
    scores: { categories: Record<string, CategoryScores>; sensoryQuadrants?: SensoryQuadrantScores };
    sentimentScores?: SentimentScores | null;
    additionalScores?: AdditionalScores | null;
    recommendations?: ReportRecommendations | null;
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

      <section className={styles.atGlanceCard}>
        <h2>At a Glance</h2>
        <div className={styles.atGlanceGrid}>
          {report.scores.sensoryQuadrants && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>Sensory profile</span>
              <span className={styles.atGlanceValue}>{report.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}</span>
            </div>
          )}
          {report.sentimentScores && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>Mood</span>
              <span className={styles.atGlanceValue}>{report.sentimentScores.moodLabel.charAt(0).toUpperCase() + report.sentimentScores.moodLabel.slice(1)}</span>
            </div>
          )}
          {report.additionalScores?.compositeMentalHealth && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>Mental health index</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.compositeMentalHealth.index}/100</span>
            </div>
          )}
          {report.additionalScores?.phq9 && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>PHQ-9 (depression)</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.phq9.total}/27</span>
            </div>
          )}
          {report.additionalScores?.gad7 && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>GAD-7 (anxiety)</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.gad7.total}/21</span>
            </div>
          )}
          {report.additionalScores?.clinicalFlags && (report.additionalScores.clinicalFlags.suicideRisk || report.additionalScores.clinicalFlags.probablePtsd || report.additionalScores.clinicalFlags.highAce) && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>Clinical flags</span>
              <span className={styles.atGlanceValue}>See details below</span>
            </div>
          )}
        </div>
      </section>

      <section className={styles.summaryCard}>
        <h2>Profile Summary</h2>
        <p className={styles.summaryInterpretation}>{primaryInterpretation}</p>
        <p className={styles.summaryHint}>This report shows sensory seeking and avoidance patterns across seven sensory systems: visual, auditory, tactile, proprioceptive, vestibular, olfactory, and gustatory. Scores indicate how much the individual seeks or avoids sensory input in each domain.</p>
      </section>

      {report.recommendations && (
        <section className={styles.recommendationsCard}>
          <h2>Executive Summary</h2>
          <p className={styles.executiveSummary}>{report.recommendations.executiveSummary}</p>

          {(report.recommendations.prioritizedRecommendations?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Prioritized Recommendations</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.prioritizedRecommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.keyStrengths?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Key Strengths</h3>
              <ul className={styles.strengthsList}>
                {report.recommendations.keyStrengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.concerns?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Clinical Concerns</h3>
              <ul className={styles.concernsList}>
                {report.recommendations.concerns.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.treatmentSuggestions?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Treatment Suggestions</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.treatmentSuggestions.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.nextSteps?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Suggested Next Steps</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.nextSteps.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.sensoryInterventions?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>Sensory Interventions</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.sensoryInterventions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {report.scores.sensoryQuadrants && (
        <section className={styles.sentimentCard}>
          <h2>Sensory Quadrant Model (Dunn 1997)</h2>
          <p className={styles.sectionIntro}>Dunn&apos;s model maps sensory processing along two dimensions: neurological threshold (high vs low) and self-regulation (passive vs active). Each quadrant has distinct implications for intervention.</p>
          <div className={styles.quadrantGrid}>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Low Registration</span>
              <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.lowRegistration}</span>
              <span className={styles.quadrantHint}>High threshold, passive</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensation Seeking</span>
              <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensationSeeking}</span>
              <span className={styles.quadrantHint}>High threshold, active</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensory Sensitivity</span>
              <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensorySensitivity}</span>
              <span className={styles.quadrantHint}>Low threshold, passive</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensation Avoiding</span>
              <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensationAvoiding}</span>
              <span className={styles.quadrantHint}>Low threshold, active</span>
            </div>
          </div>
          <p className={styles.sentimentInterpretation}>{report.scores.sensoryQuadrants.interpretation}</p>
        </section>
      )}

      {report.additionalScores?.sensoryMentalHealthCorrelation && (
        <section className={styles.sentimentCard}>
          <h2>Sensory–Mental Health Correlation</h2>
          <p className={styles.sentimentInterpretation}>{report.additionalScores.sensoryMentalHealthCorrelation.summary}</p>
        </section>
      )}

      {report.sentimentScores && (
        <section className={styles.sentimentCard}>
          <h2>Mood Assessment</h2>
          <p className={styles.sentimentLabel}>
            Overall mood: <strong>{report.sentimentScores.moodLabel.charAt(0).toUpperCase() + report.sentimentScores.moodLabel.slice(1)}</strong>
          </p>
          <p className={styles.sentimentInterpretation}>Interpretation: {report.sentimentScores.interpretation}</p>
          <p className={styles.summaryHint}>{report.sentimentScores.summary}</p>
        </section>
      )}

      {report.additionalScores?.compositeMentalHealth && (
        <section className={styles.compositeCard}>
          <h2>Composite Mental Health Index</h2>
          <p className={styles.sentimentLabel}>Index: <strong>{report.additionalScores.compositeMentalHealth.index}</strong> / 100</p>
          <p className={styles.sentimentInterpretation}>{report.additionalScores.compositeMentalHealth.interpretation}</p>
          <p className={styles.summaryHint}>Based on: {report.additionalScores.compositeMentalHealth.components.join(', ')}</p>
        </section>
      )}

      {report.additionalScores?.clinicalFlags && (report.additionalScores.clinicalFlags.suicideRisk || report.additionalScores.clinicalFlags.probablePtsd || report.additionalScores.clinicalFlags.highAce || report.additionalScores.clinicalFlags.combinedAnxietyDepression) && (
        <section className={styles.flagsCard}>
          <h2>Clinical Flags</h2>
          <ul className={styles.flagsList}>
            {report.additionalScores.clinicalFlags.suicideRisk && <li>PHQ-9 item 9 endorsed — assess suicide risk</li>}
            {report.additionalScores.clinicalFlags.probablePtsd && <li>PCL-5 suggests probable PTSD — consider diagnostic assessment</li>}
            {report.additionalScores.clinicalFlags.highAce && <li>High ACE score — trauma-informed care may be beneficial</li>}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && <li>Combined anxiety and depression — comprehensive assessment recommended</li>}
          </ul>
        </section>
      )}

      {report.additionalScores && Object.keys(report.additionalScores).filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).length > 0 && (
        <section className={styles.detailedAssessmentsCard}>
          <h2>Detailed Assessment Results</h2>
          <p className={styles.sectionIntro}>Standardized scores with clinical cutoffs and interpretations. Scores above or below certain thresholds may warrant follow-up.</p>
          {Object.entries(report.additionalScores).filter(([k]) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).map(([key, score]) => {
            const display = ASSESSMENT_DISPLAY[key];
            if (!display || !score || typeof score !== 'object') return null;
            const s = score as Record<string, unknown>;
            return (
              <div key={key} className={styles.detailedAssessmentBlock}>
                <h3>{display.label}</h3>
                <p className={styles.assessmentScore}>{display.format(score)}</p>
                <p className={styles.assessmentInterpretation}>{String(s.interpretationText || s.interpretation || '')}</p>
                {key === 'phq9' && (
                  <p className={styles.assessmentCutoffs}>Cutoffs: 0–4 minimal, 5–9 mild, 10–14 moderate, 15–19 moderately severe, 20–27 severe. Item 9 screens suicidal ideation.</p>
                )}
                {key === 'gad7' && (
                  <p className={styles.assessmentCutoffs}>Cutoffs: 0–4 minimal, 5–9 mild, 10–14 moderate, 15–21 severe.</p>
                )}
                {key === 'pcl5' && (
                  <p className={styles.assessmentCutoffs}>Cutoff ≥31 suggests probable PTSD. Subscales: intrusion, avoidance, cognition/mood, arousal.</p>
                )}
                {key === 'ace' && (
                  <p className={styles.assessmentCutoffs}>ACE ≥4 associated with increased health risks. Trauma-informed care recommended.</p>
                )}
                {key === 'k10' && (
                  <p className={styles.assessmentCutoffs}>Cutoffs: 10–19 low, 20–24 moderate, 25–29 high, 30–50 very high distress.</p>
                )}
                {key === 'cdrisc10' && (
                  <p className={styles.assessmentCutoffs}>Higher scores indicate greater resilience. &lt;24 may benefit from resilience-building.</p>
                )}
                {key === 'who5' && (
                  <p className={styles.assessmentCutoffs}>Index 0–100. &lt;28 indicates poor well-being; ≥52 good.</p>
                )}
                {Array.isArray(s.clinicalFlags) && (s.clinicalFlags as string[]).length > 0 && (
                  <ul className={styles.clinicalFlagsInline}>
                    {(s.clinicalFlags as string[]).map((f, i) => <li key={i}>{String(f)}</li>)}
                  </ul>
                )}
                {key === 'eq5d' && s.dimensions != null && typeof s.dimensions === 'object' && (
                  <div className={styles.eq5dDimensions}>
                    <h4>Dimension breakdown (1=no problems, 5=extreme)</h4>
                    <ul>
                      {Object.entries(s.dimensions as Record<string, number>).map(([dim, val]) => (
                        <li key={dim}>{dim.replace(/([A-Z])/g, ' $1').trim()}: {String(val)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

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
        <p className={styles.sectionIntro}>Seeking indicates actively pursuing sensory input; avoidance indicates withdrawing from or limiting input. Scores are normalized 0–100%.</p>
        <div className={styles.breakdown}>
          {categories.map((cat) => {
            const c = report.scores.categories[cat];
            return (
              <div key={cat} className={styles.categoryCard}>
                <h3>{CATEGORY_LABELS[cat] || cat}</h3>
                <p className={styles.interpretation}>{c.interpretation}</p>
                <div className={styles.scores}>
                  <span>Seeking: {c.seekingNormalized}%</span>
                  <span>Avoidance: {c.avoidanceNormalized}%</span>
                </div>
                <p className={styles.categoryDetail}>
                  {c.seekingNormalized >= 70 ? 'High seeking — may benefit from structured sensory input opportunities.' : c.seekingNormalized >= 40 ? 'Moderate seeking.' : 'Lower seeking.'}
                  {' '}
                  {c.avoidanceNormalized >= 70 ? 'High avoidance — consider reducing intensity and offering choice.' : c.avoidanceNormalized >= 40 ? 'Moderate avoidance.' : 'Lower avoidance.'}
                </p>
              </div>
            );
          })}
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
