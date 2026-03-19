/**
 * Test/sample report preview showing how a report will look for the selected questionnaires.
 * Used by admins to preview report structure before patients complete assessments.
 */

import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api, apiBlob } from '../api/client';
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
import { ASSESSMENT_IDS, type AssessmentId } from '../config/assessments';
import ReportGraph from '../components/ReportGraph';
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

const SAMPLE_CATEGORY_SCORES = {
  VISUAL: { seekingNormalized: 65, avoidanceNormalized: 42, interpretation: 'Sensory Seeking' },
  AUDITORY: { seekingNormalized: 48, avoidanceNormalized: 72, interpretation: 'Sensory Avoiding' },
  TACTILE: { seekingNormalized: 55, avoidanceNormalized: 38, interpretation: 'Sensory Seeking' },
  PROPRIOCEPTIVE: { seekingNormalized: 70, avoidanceNormalized: 25, interpretation: 'Sensory Seeking' },
  VESTIBULAR: { seekingNormalized: 35, avoidanceNormalized: 68, interpretation: 'Sensory Avoiding' },
  OLFACTORY: { seekingNormalized: 42, avoidanceNormalized: 58, interpretation: 'Sensory Avoiding' },
  GUSTATORY: { seekingNormalized: 60, avoidanceNormalized: 45, interpretation: 'Mixed Profile' },
};

const SAMPLE_SENSORY_QUADRANTS = {
  lowRegistration: 18,
  sensationSeeking: 42,
  sensorySensitivity: 35,
  sensationAvoiding: 48,
  dominantQuadrant: 'sensationAvoiding',
  interpretation: 'Sensation avoiding pattern: actively avoids sensory input.',
};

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

type CategoryScore = { seekingNormalized: number; avoidanceNormalized: number; interpretation: string };

function buildSampleReport(assessments: AssessmentId[]) {
  const hasSensory = assessments.includes('sensory');
  const hasSentiment = assessments.includes('sentiment');

  const scores = hasSensory
    ? { categories: SAMPLE_CATEGORY_SCORES as Record<string, CategoryScore>, sensoryQuadrants: SAMPLE_SENSORY_QUADRANTS }
    : { categories: {} as Record<string, CategoryScore>, sensoryQuadrants: undefined };

  const sentimentScores = hasSentiment
    ? {
        depressionScore: 0.3,
        overallMood: 0.65,
        interpretation: 'Mild low mood with preserved interest.',
        moodLabel: 'moderate',
        summary: 'Patient reports moderate mood with some low mood indicators. Consider follow-up if symptoms persist.',
      }
    : null;

  const additionalScores: Record<string, unknown> = {};
  if (assessments.includes('phq9')) {
    additionalScores.phq9 = { total: 8, interpretation: 'mild', interpretationText: 'Mild depression. Monitor and consider follow-up.' };
  }
  if (assessments.includes('gad7')) {
    additionalScores.gad7 = { total: 6, interpretation: 'mild', interpretationText: 'Mild anxiety. Monitor and consider follow-up.' };
  }
  if (assessments.includes('pss4')) {
    additionalScores.pss4 = { total: 7, interpretation: 'moderate', interpretationText: 'Moderate perceived stress.' };
  }
  if (assessments.includes('who5')) {
    additionalScores.who5 = { rawTotal: 15, index: 60, interpretation: 'good', interpretationText: 'Good well-being.' };
  }
  if (assessments.includes('k10')) {
    additionalScores.k10 = { total: 18, interpretation: 'moderate', interpretationText: 'Moderate psychological distress.' };
  }
  if (assessments.includes('cdrisc10')) {
    additionalScores.cdrisc10 = { total: 28, interpretation: 'good', interpretationText: 'Good resilience.' };
  }
  if (assessments.includes('rosenberg')) {
    additionalScores.rosenberg = { total: 22, interpretation: 'moderate', interpretationText: 'Moderate self-esteem.' };
  }
  if (assessments.includes('pcl5')) {
    additionalScores.pcl5 = { total: 35, interpretation: 'moderate', interpretationText: 'Probable PTSD. Consider diagnostic assessment.', probablePtsd: true };
  }
  if (assessments.includes('ace')) {
    additionalScores.ace = { total: 5, interpretation: 'high', interpretationText: 'High ACE score. Associated with increased health risks. Trauma-informed care may be beneficial.' };
  }
  if (assessments.includes('eq5d')) {
    additionalScores.eq5d = { dimensions: { mobility: 1, selfCare: 1, usualActivities: 2, pain: 2, anxiety: 2 }, indexScore: 75, interpretation: 'Good health-related quality of life.' };
  }

  const hasMentalHealth = ['phq9', 'gad7', 'who5', 'k10'].some((id) => assessments.includes(id as AssessmentId));
  if (hasMentalHealth && hasSensory) {
    additionalScores.sensoryMentalHealthCorrelation = {
      insights: ['Sensation avoiding/sensitivity patterns may correlate with elevated anxiety.'],
      summary: 'Sensation avoiding/sensitivity patterns may correlate with elevated anxiety.',
    };
  }

  const compositeComponents = ['who5', 'phq9', 'gad7', 'k10'].filter((id) => assessments.includes(id as AssessmentId));
  if (compositeComponents.length > 0) {
    additionalScores.compositeMentalHealth = {
      index: 62,
      components: compositeComponents.map((id) => id.toUpperCase()),
      interpretation: 'Moderate overall mental health.',
    };
  }

  const hasPcl5 = assessments.includes('pcl5');
  const hasAce = assessments.includes('ace');
  const pcl5Probable = (additionalScores.pcl5 as { probablePtsd?: boolean })?.probablePtsd ?? false;
  const aceTotal = (additionalScores.ace as { total?: number })?.total ?? 0;
  const phq9Total = (additionalScores.phq9 as { total?: number })?.total ?? 0;
  const gad7Total = (additionalScores.gad7 as { total?: number })?.total ?? 0;
  const hasPhq9 = assessments.includes('phq9');
  const hasGad7 = assessments.includes('gad7');

  const hasFlags = (hasPcl5 && pcl5Probable) || (hasAce && aceTotal >= 4) || (hasPhq9 && hasGad7 && phq9Total >= 10 && gad7Total >= 10);

  if (hasFlags) {
    additionalScores.clinicalFlags = {
      suicideRisk: false,
      probablePtsd: hasPcl5 && pcl5Probable,
      highAce: hasAce && aceTotal >= 4,
      combinedAnxietyDepression: hasPhq9 && hasGad7 && phq9Total >= 10 && gad7Total >= 10,
    };
  }

  return {
    patientName: 'Sample Patient (Preview)',
    createdAt: new Date().toISOString(),
    scores: scores,
    sentimentScores: sentimentScores,
    additionalScores: Object.keys(additionalScores).length > 0 ? (additionalScores as {
      phq9?: { total: number; interpretationText: string };
      gad7?: { total: number; interpretationText: string };
      pss4?: { total: number; interpretationText: string };
      who5?: { index: number; interpretationText: string };
      k10?: { total: number; interpretationText: string };
      cdrisc10?: { total: number; interpretationText: string };
      rosenberg?: { total: number; interpretationText: string };
      pcl5?: { total: number; interpretationText: string; probablePtsd?: boolean };
      ace?: { total: number; interpretationText: string };
      eq5d?: { indexScore: number; interpretation: string };
      clinicalFlags?: { suicideRisk?: boolean; probablePtsd?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean };
      compositeMentalHealth?: { index: number; interpretation: string; components: string[] };
      sensoryMentalHealthCorrelation?: { summary: string };
    }) : null,
    therapistNotes: [],
    followUpResponses: [],
  };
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

export default function ReportPreview() {
  const [searchParams] = useSearchParams();
  const [pdfLoading, setPdfLoading] = useState<'view' | 'download' | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'report' | 'graph'>('report');
  const [report, setReport] = useState<ReturnType<typeof buildSampleReport> | null>(null);
  const assessmentsParam = searchParams.get('assessments');
  const assessments: AssessmentId[] = assessmentsParam
    ? assessmentsParam.split(',').filter((id): id is AssessmentId => ASSESSMENT_IDS.includes(id as AssessmentId))
    : ['sensory', 'sentiment'];

  const assessmentsList: AssessmentId[] = assessments.length > 0 ? assessments : (['sensory', 'sentiment'] as AssessmentId[]);

  useEffect(() => {
    const fallback = buildSampleReport(assessmentsList);
    api<typeof fallback & { recommendations?: ReportRecommendations }>(
      `/reports/preview?assessments=${encodeURIComponent(assessmentsList.join(','))}`
    )
      .then((data) => setReport({ ...fallback, ...data } as ReturnType<typeof buildSampleReport> & { recommendations?: ReportRecommendations }))
      .catch(() => setReport(fallback as ReturnType<typeof buildSampleReport>));
  }, [assessmentsList.join(',')]);

  const displayReport = report ?? buildSampleReport(assessmentsList);
  const categories = Object.keys(displayReport.scores.categories) as string[];
  const assessmentsQuery = (assessments.length > 0 ? assessments : ['sensory', 'sentiment']).join(',');
  const pdfUrl = `/reports/preview/pdf?assessments=${encodeURIComponent(assessmentsQuery)}`;

  const fetchPdfBlob = async (): Promise<Blob> => {
    try {
      return await apiBlob(pdfUrl);
    } catch {
      try {
        return await apiBlob(`/report-preview-pdf?assessments=${encodeURIComponent(assessmentsQuery)}`);
      } catch {
        return await apiBlob(`/reports/preview/pdf?assessments=${encodeURIComponent(assessmentsQuery)}`);
      }
    }
  };

  const viewPdf = async () => {
    setPdfError(null);
    const w = window.open('', '_blank');
    setPdfLoading('view');
    try {
      const blob = await fetchPdfBlob();
      const url = URL.createObjectURL(blob);
      if (w) {
        w.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Failed to load PDF');
      if (w) w.close();
    } finally {
      setPdfLoading(null);
    }
  };

  const downloadPdf = async () => {
    setPdfError(null);
    setPdfLoading('download');
    try {
      const blob = await fetchPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'soulful-sensory-report-preview.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Failed to download PDF');
    } finally {
      setPdfLoading(null);
    }
  };
  const categoryScores = displayReport.scores.categories;

  const radarData = categories.map((cat) => ({
    category: CATEGORY_LABELS[cat] || cat,
    seeking: categoryScores[cat].seekingNormalized,
    avoidance: categoryScores[cat].avoidanceNormalized,
    fullMark: 100,
  }));

  const barData = categories.map((cat) => ({
    name: CATEGORY_LABELS[cat] || cat,
    Seeking: categoryScores[cat].seekingNormalized,
    Avoidance: categoryScores[cat].avoidanceNormalized,
  }));

  const interpCounts = categories.reduce<Record<string, number>>((acc, cat) => {
    const i = categoryScores[cat].interpretation;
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
            <p className={styles.headerMeta}>
              {displayReport.patientName} • {new Date(displayReport.createdAt).toLocaleDateString()} • <em>Preview</em>
            </p>
          </div>
          <div className={styles.headerActions}>
            <button onClick={viewPdf} className={styles.viewPdfBtn} disabled={!!pdfLoading}>
              {pdfLoading === 'view' ? 'Opening...' : 'View PDF'}
            </button>
            <button onClick={downloadPdf} className={styles.downloadBtn} disabled={!!pdfLoading}>
              {pdfLoading === 'download' ? 'Downloading...' : 'Download PDF'}
            </button>
            <Link to="/admin" className={styles.viewPdfBtn}>
              Back to Admin
            </Link>
          </div>
        </div>
      </div>

      <div className={styles.viewToggle}>
        <button
          type="button"
          className={viewMode === 'report' ? styles.viewToggleActive : styles.viewToggleBtn}
          onClick={() => setViewMode('report')}
        >
          Report View
        </button>
        <button
          type="button"
          className={viewMode === 'graph' ? styles.viewToggleActive : styles.viewToggleBtn}
          onClick={() => setViewMode('graph')}
        >
          Interactive Graph
        </button>
      </div>

      {viewMode === 'graph' && (
        <section className={styles.graphSection}>
          <h2>Results, Links & Deductions</h2>
          <p className={styles.graphIntro}>
            Explore how assessment results connect to clinical deductions and recommendations. Click nodes for details. Pan and zoom to navigate.
          </p>
          <ReportGraph
            report={{
              scores: displayReport.scores,
              sentimentScores: displayReport.sentimentScores,
              additionalScores: displayReport.additionalScores as Record<string, unknown> | null,
              recommendations: (displayReport as { recommendations?: ReportRecommendations }).recommendations ?? null,
            }}
          />
        </section>
      )}

      {pdfError && (
        <div className={styles.previewBanner} style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)', borderColor: '#dc2626', color: '#991b1b' }}>
          {pdfError}
        </div>
      )}

      {viewMode === 'report' && (
        <>
      <div className={styles.previewBanner}>
        <strong>Test Report Preview</strong> — This shows how a report will look (web + PDF) when patients complete the selected assessments:{' '}
        {assessments.join(', ')}. Data is sample/dummy for demonstration. Use <strong>View PDF</strong> or <strong>Download PDF</strong> above to see the PDF report.
      </div>

      {(displayReport.scores.sensoryQuadrants || displayReport.sentimentScores || displayReport.additionalScores?.compositeMentalHealth || displayReport.additionalScores?.phq9 || displayReport.additionalScores?.gad7) && (
        <section className={styles.atGlanceCard}>
          <h2>At a Glance</h2>
          <div className={styles.atGlanceGrid}>
            {displayReport.scores.sensoryQuadrants && (
              <div className={styles.atGlanceItem}>
                <span className={styles.atGlanceLabel}>Sensory profile</span>
                <span className={styles.atGlanceValue}>{displayReport.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}</span>
              </div>
            )}
            {displayReport.sentimentScores && (
              <div className={styles.atGlanceItem}>
                <span className={styles.atGlanceLabel}>Mood</span>
                <span className={styles.atGlanceValue}>{displayReport.sentimentScores.moodLabel.charAt(0).toUpperCase() + displayReport.sentimentScores.moodLabel.slice(1)}</span>
              </div>
            )}
            {displayReport.additionalScores?.compositeMentalHealth && (
              <div className={styles.atGlanceItem}>
                <span className={styles.atGlanceLabel}>Mental health index</span>
                <span className={styles.atGlanceValue}>{(displayReport.additionalScores.compositeMentalHealth as { index: number }).index}/100</span>
              </div>
            )}
            {displayReport.additionalScores?.phq9 && (
              <div className={styles.atGlanceItem}>
                <span className={styles.atGlanceLabel}>PHQ-9 (depression)</span>
                <span className={styles.atGlanceValue}>{(displayReport.additionalScores.phq9 as { total: number }).total}/27</span>
              </div>
            )}
            {displayReport.additionalScores?.gad7 && (
              <div className={styles.atGlanceItem}>
                <span className={styles.atGlanceLabel}>GAD-7 (anxiety)</span>
                <span className={styles.atGlanceValue}>{(displayReport.additionalScores.gad7 as { total: number }).total}/21</span>
              </div>
            )}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className={styles.summaryCard}>
          <h2>Profile Summary</h2>
          <p className={styles.summaryInterpretation}>{primaryInterpretation}</p>
          <p className={styles.summaryHint}>This report shows sensory seeking and avoidance patterns across seven sensory systems: visual, auditory, tactile, proprioceptive, vestibular, olfactory, and gustatory.</p>
        </section>
      )}

      {categories.length === 0 && (
        <section className={styles.summaryCard}>
          <h2>Profile Summary</h2>
          <p className={styles.summaryHint}>Sensory Profile is not selected. Reports without sensory data will not include radar charts or category breakdown.</p>
        </section>
      )}

      {(() => {
        const recs = (displayReport as { recommendations?: ReportRecommendations }).recommendations;
        return recs && (
          <section className={styles.recommendationsCard}>
            <h2>Executive Summary</h2>
            <p className={styles.executiveSummary}>{recs.executiveSummary}</p>
            {(recs.prioritizedRecommendations?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Prioritized Recommendations</h3>
                <ul className={styles.recommendationList}>
                  {recs.prioritizedRecommendations!.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
            {(recs.keyStrengths?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Key Strengths</h3>
                <ul className={styles.strengthsList}>
                  {recs.keyStrengths!.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {(recs.concerns?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Clinical Concerns</h3>
                <ul className={styles.concernsList}>
                  {recs.concerns!.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {(recs.treatmentSuggestions?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Treatment Suggestions</h3>
                <ul className={styles.recommendationList}>
                  {recs.treatmentSuggestions!.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {(recs.nextSteps?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Suggested Next Steps</h3>
                <ul className={styles.recommendationList}>
                  {recs.nextSteps!.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
              </div>
            )}
            {(recs.sensoryInterventions?.length ?? 0) > 0 && (
              <div className={styles.recommendationBlock}>
                <h3>Sensory Interventions</h3>
                <ul className={styles.recommendationList}>
                  {recs.sensoryInterventions!.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })()}

      {displayReport.scores.sensoryQuadrants && (
        <section className={styles.sentimentCard}>
          <h2>Sensory Quadrant Model (Dunn 1997)</h2>
          <p className={styles.sectionIntro}>Dunn&apos;s model maps sensory processing along two dimensions: neurological threshold (high vs low) and self-regulation (passive vs active).</p>
          <div className={styles.quadrantGrid}>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Low Registration</span>
              <span className={styles.quadrantValue}>{displayReport.scores.sensoryQuadrants.lowRegistration}</span>
              <span className={styles.quadrantHint}>High threshold, passive</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensation Seeking</span>
              <span className={styles.quadrantValue}>{displayReport.scores.sensoryQuadrants.sensationSeeking}</span>
              <span className={styles.quadrantHint}>High threshold, active</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensory Sensitivity</span>
              <span className={styles.quadrantValue}>{displayReport.scores.sensoryQuadrants.sensorySensitivity}</span>
              <span className={styles.quadrantHint}>Low threshold, passive</span>
            </div>
            <div className={styles.quadrantItem}>
              <span className={styles.quadrantLabel}>Sensation Avoiding</span>
              <span className={styles.quadrantValue}>{displayReport.scores.sensoryQuadrants.sensationAvoiding}</span>
              <span className={styles.quadrantHint}>Low threshold, active</span>
            </div>
          </div>
          <p className={styles.sentimentInterpretation}>{displayReport.scores.sensoryQuadrants.interpretation}</p>
        </section>
      )}

      {displayReport.additionalScores?.sensoryMentalHealthCorrelation ? (
        <section className={styles.sentimentCard}>
          <h2>Sensory–Mental Health Correlation</h2>
          <p className={styles.sentimentInterpretation}>
            {String((displayReport.additionalScores.sensoryMentalHealthCorrelation as { summary: string }).summary)}
          </p>
        </section>
      ) : null}

      {displayReport.sentimentScores ? (
        <section className={styles.sentimentCard}>
          <h2>Mood Assessment</h2>
          <p className={styles.sentimentLabel}>
            Overall mood: <strong>{displayReport.sentimentScores.moodLabel.charAt(0).toUpperCase() + displayReport.sentimentScores.moodLabel.slice(1)}</strong>
          </p>
          <p className={styles.sentimentInterpretation}>Interpretation: {displayReport.sentimentScores.interpretation}</p>
          <p className={styles.summaryHint}>{displayReport.sentimentScores.summary}</p>
        </section>
      ) : null}

      {displayReport.additionalScores?.compositeMentalHealth != null ? (
        <section className={styles.compositeCard}>
          <h2>Composite Mental Health Index</h2>
          <p className={styles.sentimentLabel}>
            Index: <strong>{(displayReport.additionalScores.compositeMentalHealth as { index: number }).index}</strong> / 100
          </p>
          <p className={styles.sentimentInterpretation}>
            {(displayReport.additionalScores.compositeMentalHealth as { interpretation: string }).interpretation}
          </p>
          <p className={styles.summaryHint}>
            Based on: {(displayReport.additionalScores.compositeMentalHealth as { components: string[] }).components.join(', ')}
          </p>
        </section>
      ) : null}

      {displayReport.additionalScores?.clinicalFlags &&
        ((displayReport.additionalScores.clinicalFlags as { suicideRisk?: boolean; probablePtsd?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean }).suicideRisk ||
          (displayReport.additionalScores.clinicalFlags as { probablePtsd?: boolean }).probablePtsd ||
          (displayReport.additionalScores.clinicalFlags as { highAce?: boolean }).highAce ||
          (displayReport.additionalScores.clinicalFlags as { combinedAnxietyDepression?: boolean }).combinedAnxietyDepression) && (
        <section className={styles.flagsCard}>
          <h2>Clinical Flags</h2>
          <ul className={styles.flagsList}>
            {(displayReport.additionalScores.clinicalFlags as { suicideRisk?: boolean }).suicideRisk && (
              <li>PHQ-9 item 9 endorsed — assess suicide risk</li>
            )}
            {(displayReport.additionalScores.clinicalFlags as { probablePtsd?: boolean }).probablePtsd && (
              <li>PCL-5 suggests probable PTSD — consider diagnostic assessment</li>
            )}
            {(displayReport.additionalScores.clinicalFlags as { highAce?: boolean }).highAce && (
              <li>High ACE score — trauma-informed care may be beneficial</li>
            )}
            {(displayReport.additionalScores.clinicalFlags as { combinedAnxietyDepression?: boolean }).combinedAnxietyDepression && (
              <li>Combined anxiety and depression — comprehensive assessment recommended</li>
            )}
          </ul>
        </section>
      )}

      {displayReport.additionalScores &&
        Object.keys(displayReport.additionalScores)
          .filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k))
          .length > 0 && (
          <section className={styles.sentimentCard}>
            <h2>Additional Assessments</h2>
            {Object.entries(displayReport.additionalScores)
              .filter(([k]) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k))
              .map(([key, score]) => {
                const display = ASSESSMENT_DISPLAY[key];
                if (!display || !score || typeof score !== 'object') return null;
                return (
                  <div key={key} className={styles.assessmentBlock}>
                    <h3>{display.label}</h3>
                    <p className={styles.sentimentLabel}>{display.format(score)}</p>
                    <p className={styles.sentimentInterpretation}>
                      {(score as { interpretationText?: string; interpretation?: string }).interpretationText ||
                        (score as { interpretation?: string }).interpretation}
                    </p>
                  </div>
                );
              })}
          </section>
        )}

      {categories.length > 0 && (
        <div className={styles.chartsGrid}>
          <section className={styles.section}>
            <h2>Radar Chart</h2>
            <div className={styles.chart}>
              <ResponsiveContainer width="100%" height={350}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} />
                  <Radar name="Seeking" dataKey="seeking" stroke="#7dd3a0" fill="#7dd3a0" fillOpacity={0.4} />
                  <Radar name="Avoidance" dataKey="avoidance" stroke="#5cb85c" fill="#5cb85c" fillOpacity={0.3} />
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
      )}

      {categories.length > 0 && (
        <section className={styles.section}>
          <h2>Category Breakdown</h2>
          <div className={styles.breakdown}>
            {categories.map((cat) => (
              <div key={cat} className={styles.categoryCard}>
                <h3>{CATEGORY_LABELS[cat] || cat}</h3>
                <p className={styles.interpretation}>{categoryScores[cat].interpretation}</p>
                <div className={styles.scores}>
                  <span>Seeking: {categoryScores[cat].seekingNormalized}%</span>
                  <span>Avoidance: {categoryScores[cat].avoidanceNormalized}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
}
