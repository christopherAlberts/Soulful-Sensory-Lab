import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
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
  Cell,
  ScatterChart,
  Scatter,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { api, apiBlob } from '../api/client';
import ReportGraph from '../components/ReportGraph';
import CollapsibleSection from '../components/CollapsibleSection';
import type { ReportResponseEvidence } from '../components/ReportEvidencePanel/ReportEvidencePanel';
import QuestionnaireResponsesExplorer, {
  reportResponseEvidenceHasContent,
} from '../components/QuestionnaireResponsesExplorer/QuestionnaireResponsesExplorer';
import SupportingAnswers from '../components/SupportingAnswers/SupportingAnswers';
import { ASSESSMENT_TYPES } from '../config/assessments';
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
  sensoryMentalHealthCorrelation?: { insights?: string[]; summary: string };
}

interface ReportRecommendations {
  executiveSummary: string;
  keyStrengths: string[];
  concerns: string[];
  treatmentSuggestions: string[];
  nextSteps: string[];
  sensoryInterventions: string[];
  prioritizedRecommendations: string[];
  clinicalPriority?: number;
  clinicalPriorityLabel?: string;
  sensoryDomainAnalysis?: string[];
  mentalHealthNarrative?: string[];
  clinicalSynthesis?: string[];
  functionalImplications?: string[];
  monitoringAndFollowUp?: string[];
}

export type ReportIntegrationInsights = {
  generatedAt: string;
  awellCrossCheck?: {
    phq9?: { ours: number; awell: number | null; match: boolean | null; interpretation?: string | null; note?: string };
    gad7?: { ours: number; awell: number | null; match: boolean | null; interpretation?: string | null; note?: string };
  };
  harmony?: { summaryLines: string[]; error?: string };
  llm?: { patientEducation: string[]; disclaimer: string; error?: string };
  vendorRelay?: { targets: string[]; allAccepted: boolean; errors?: string[] };
};

function hasReportIntegrationContent(ins: ReportIntegrationInsights | null | undefined): boolean {
  if (!ins) return false;
  if (ins.awellCrossCheck?.phq9 || ins.awellCrossCheck?.gad7) return true;
  if (ins.harmony && (ins.harmony.summaryLines?.length || ins.harmony.error)) return true;
  if (ins.llm && (ins.llm.patientEducation?.length || ins.llm.error)) return true;
  if (ins.vendorRelay && ins.vendorRelay.targets?.length) return true;
  return false;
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
  aq10: { label: 'AQ-10 (Autism Screening)', format: (s) => `Score: ${s.total} / 10${s.suggestReferral ? ' • Referral suggested' : ''}` },
  isi: { label: 'ISI (Insomnia)', format: (s) => `Score: ${s.total} / 28` },
  phq2: { label: 'PHQ-2 (Depression Brief)', format: (s) => `Score: ${s.total} / 6` },
  gad2: { label: 'GAD-2 (Anxiety Brief)', format: (s) => `Score: ${s.total} / 6` },
  catq: { label: 'CAT-Q (Camouflaging)', format: (s) => `Total: ${s.total} | Compensation: ${s.compensation} | Masking: ${s.masking} | Assimilation: ${s.assimilation}` },
  raads14: { label: 'RAADS-14 (Autism)', format: (s) => `Score: ${s.total} / 42${s.suggestReferral ? ' • Referral suggested' : ''}` },
  spsq10: { label: 'SPSQ-10 (Sensitivity)', format: (s) => `Score: ${s.total} / 60` },
  overload: { label: 'Sensory Overload', format: (s) => `Score: ${s.total} / 20` },
  intero: { label: 'Interoception', format: (s) => `Score: ${s.total} / 30` },
  burnout: { label: 'Burnout Brief', format: (s) => `Score: ${s.total} / 30` },
};

type ReportData = {
  id?: string;
  patientName: string;
  createdAt: string;
  scores: { categories: Record<string, CategoryScores>; sensoryQuadrants?: SensoryQuadrantScores };
  sentimentScores?: SentimentScores | null;
  additionalScores?: AdditionalScores | null;
  recommendations?: ReportRecommendations | null;
  therapistNotes?: TherapistNote[];
  followUpResponses?: { questionText: string; followUpText: string }[];
  assessmentsIncluded?: string[];
  questionnaireCompletedAt?: string | null;
  responseEvidence?: ReportResponseEvidence | null;
  integrationInsights?: ReportIntegrationInsights | null;
};

export interface ReportProps {
  previewReport?: ReportData | null;
  previewAssessments?: string;
}

export default function Report({ previewReport, previewAssessments }: ReportProps = {}) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useTranslation();
  const isPreview = !!previewReport;
  const [report, setReport] = useState<ReportData | null>(previewReport ?? null);
  const [loading, setLoading] = useState(!previewReport);
  const [error, setError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [pdfLoading, setPdfLoading] = useState<'view' | 'download' | 'toolkit' | 'fhir' | null>(null);
  const [viewMode, setViewMode] = useState<'report' | 'graph'>('report');
  const [copySuccess, setCopySuccess] = useState<boolean | null>(null);

  const canAddNotes = user?.role === 'THERAPIST' || user?.role === 'ADMIN';

  const tocEntries = useMemo(() => {
    if (!report) return [] as { id: string; label: string }[];
    const r = report;
    const items: { id: string; label: string }[] = [];
    if (r.recommendations?.clinicalPriority != null) {
      items.push({ id: 'clinical-priority', label: t('report.clinicalPriority') });
    }
    if (r.recommendations) {
      items.push({ id: 'executive-summary', label: t('report.executiveSummary') });
      const rec = r.recommendations;
      if (rec.sensoryDomainAnalysis?.length) {
        items.push({ id: 'detailed-sensory-domains', label: t('report.detailedSensoryDomainsTitle') });
      }
      if (rec.mentalHealthNarrative?.length) {
        items.push({ id: 'detailed-mental-health-narrative', label: t('report.detailedMentalHealthNarrativeTitle') });
      }
      if (rec.clinicalSynthesis?.length) {
        items.push({ id: 'clinical-synthesis-detail', label: t('report.clinicalSynthesisTitle') });
      }
      if (rec.functionalImplications?.length) {
        items.push({ id: 'functional-implications', label: t('report.functionalImplicationsTitle') });
      }
      if (rec.monitoringAndFollowUp?.length) {
        items.push({ id: 'monitoring-follow-up', label: t('report.monitoringFollowUpTitle') });
      }
    }
    if (hasReportIntegrationContent(r.integrationInsights)) {
      items.push({ id: 'integration-enrichment', label: t('report.integrationEnrichmentTitle') });
    }
    items.push({ id: 'at-a-glance', label: t('report.atAGlance') });
    if (reportResponseEvidenceHasContent(r.responseEvidence ?? { sensoryByCategory: {}, moodAnswers: [], standardizedByAssessment: {} })) {
      items.push({ id: 'questionnaire-responses-explorer', label: t('report.responsesTrailTitle') });
    }
    items.push({ id: 'profile-summary', label: t('report.profileSummary') });
    if (r.scores.sensoryQuadrants) {
      items.push({ id: 'sensory-quadrant', label: t('report.sensoryQuadrant') });
    }
    if (r.additionalScores?.sensoryMentalHealthCorrelation) {
      items.push({ id: 'sensory-mental-health', label: t('report.sensoryMentalHealth') });
    }
    if (r.sentimentScores) {
      items.push({ id: 'mood-assessment', label: t('report.moodAssessment') });
    }
    if (r.additionalScores?.compositeMentalHealth) {
      items.push({ id: 'composite-mental-health', label: t('report.compositeIndex') });
    }
    if (
      r.additionalScores?.clinicalFlags &&
      (r.additionalScores.clinicalFlags.suicideRisk ||
        r.additionalScores.clinicalFlags.probablePtsd ||
        r.additionalScores.clinicalFlags.highAce ||
        r.additionalScores.clinicalFlags.combinedAnxietyDepression)
    ) {
      items.push({ id: 'clinical-flags', label: t('report.clinicalFlags') });
    }
    if (
      r.additionalScores &&
      Object.keys(r.additionalScores).filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).length > 0
    ) {
      items.push({ id: 'detailed-assessments', label: t('report.detailedAssessments') });
    }
    items.push({ id: 'charts', label: t('report.charts') });
    items.push({ id: 'category-breakdown', label: t('report.categoryBreakdown') });
    if (r.followUpResponses && r.followUpResponses.length > 0) {
      items.push({ id: 'patient-context', label: t('report.patientContext') });
    }
    items.push({ id: 'patient-summary', label: t('report.patientSummary') });
    items.push({ id: 'understanding-scores', label: t('report.understandingScores') });
    items.push({ id: 'communication', label: t('report.communicationPageTitle') });
    items.push({ id: 'resources', label: t('report.resources') });
    if (!isPreview && (r.therapistNotes?.length || canAddNotes)) {
      items.push({ id: 'therapist-notes', label: t('report.therapistNotes') });
    }
    items.push({ id: 'report-document-footer', label: t('report.documentFooterTitle') });
    return items;
  }, [report, isPreview, canAddNotes, t]);

  const topCategoryPatterns = useMemo(() => {
    if (!report) return [] as { cat: string; dist: number; interpretation: string; seekingNormalized: number; avoidanceNormalized: number }[];
    const cats = Object.keys(report.scores.categories);
    return cats
      .map((cat) => {
        const c = report.scores.categories[cat];
        const dist = Math.hypot(c.seekingNormalized - 50, c.avoidanceNormalized - 50);
        return {
          cat,
          dist,
          interpretation: c.interpretation,
          seekingNormalized: c.seekingNormalized,
          avoidanceNormalized: c.avoidanceNormalized,
        };
      })
      .sort((a, b) => b.dist - a.dist)
      .slice(0, 3);
  }, [report]);

  const loadReport = () => {
    if (!id || isPreview) return;
    setError(null);
    api<ReportData>(`/reports/${id}`)
      .then(setReport)
      .catch((err) => setError(err.message || 'Failed to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (previewReport) {
      setReport(previewReport);
      setLoading(false);
      return;
    }
    if (!id) return;
    setLoading(true);
    loadReport();
  }, [id, previewReport]);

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

  const downloadToolkit = async () => {
    if (!id) return;
    setPdfLoading('toolkit');
    try {
      const blob = await apiBlob(`/reports/${id}/toolkit`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sensory-toolkit-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to download toolkit');
    } finally {
      setPdfLoading(null);
    }
  };

  const viewPDF = async () => {
    if (isPreview && previewAssessments) {
      setPdfLoading('view');
      try {
        const q = `?assessments=${encodeURIComponent(previewAssessments)}`;
        let blob: Blob;
        try {
          blob = await apiBlob(`/report-preview-pdf${q}`);
        } catch {
          blob = await apiBlob(`/reports/preview/pdf${q}`);
        }
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch (err) {
        setError('Failed to load PDF');
      } finally {
        setPdfLoading(null);
      }
      return;
    }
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
    if (isPreview && previewAssessments) {
      setPdfLoading('download');
      try {
        const q = `?assessments=${encodeURIComponent(previewAssessments)}`;
        let blob: Blob;
        try {
          blob = await apiBlob(`/report-preview-pdf${q}`);
        } catch {
          blob = await apiBlob(`/reports/preview/pdf${q}`);
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'soulful-sensory-report-preview.pdf';
        a.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        setError('Failed to download PDF');
      } finally {
        setPdfLoading(null);
      }
      return;
    }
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

  const downloadFHIR = async () => {
    if (!id) return;
    setPdfLoading('fhir');
    try {
      const bundle = await api<Record<string, unknown>>(`/reports/${id}/fhir`);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/fhir+json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soulful-sensory-report-${id}.fhir.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export FHIR');
    } finally {
      setPdfLoading(null);
    }
  };

  if (loading && !report) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>{t('report.loadingReport')}</div>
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

  const communicationPointsRaw = t('report.communicationPoints', { returnObjects: true });
  const communicationList = Array.isArray(communicationPointsRaw) ? (communicationPointsRaw as string[]) : [];
  const resourceCitationsRaw = t('report.resourceCitations', { returnObjects: true });
  const resourceCitationsList = Array.isArray(resourceCitationsRaw) ? (resourceCitationsRaw as string[]) : [];
  const assessmentBatteryLine = (report.assessmentsIncluded ?? [])
    .map((id) => (ASSESSMENT_TYPES as Record<string, { label: string }>)[id]?.label || id)
    .join(', ');
  const showMentalHealthUnderstanding =
    !!report.additionalScores &&
    Object.entries(report.additionalScores).some(([k, v]) => {
      if (['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)) return false;
      return v != null && typeof v === 'object';
    });

  const responseEvidence: ReportResponseEvidence =
    report.responseEvidence ?? {
      sensoryByCategory: {},
      moodAnswers: [],
      standardizedByAssessment: {},
    };

  const evidenceHasRows = reportResponseEvidenceHasContent(responseEvidence);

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

  // Mental health comparison chart data (normalized 0–100 for display)
  const mentalHealthChartData: { name: string; score: number; max: number; fill: string }[] = [];
  const as = report.additionalScores;
  if (as?.phq9) mentalHealthChartData.push({ name: 'PHQ-9', score: Math.round(100 - (as.phq9.total / 27) * 100), max: 100, fill: '#7dd3a0' });
  if (as?.gad7) mentalHealthChartData.push({ name: 'GAD-7', score: Math.round(100 - (as.gad7!.total / 21) * 100), max: 100, fill: '#5cb85c' });
  if (as?.who5) mentalHealthChartData.push({ name: 'WHO-5', score: as.who5!.index, max: 100, fill: '#14b8a6' });
  if (as?.k10) mentalHealthChartData.push({ name: 'K10', score: Math.round(100 - ((as.k10!.total - 10) / 40) * 100), max: 100, fill: '#0d9488' });
  if (as?.cdrisc10) mentalHealthChartData.push({ name: 'CD-RISC', score: Math.round((as.cdrisc10!.total / 40) * 100), max: 100, fill: '#2dd4bf' });
  if (as?.rosenberg) mentalHealthChartData.push({ name: 'Self-Esteem', score: Math.round((as.rosenberg!.total / 30) * 100), max: 100, fill: '#5eead4' });

  // Sensory–mental health scatter (category avg vs composite index)
  const compositeIndex = as?.compositeMentalHealth?.index;
  const scatterData = compositeIndex != null && categories.length > 0
    ? categories.map((cat) => {
        const c = report.scores.categories[cat];
        const avgSensory = (c.seekingNormalized + (100 - c.avoidanceNormalized)) / 2;
        return { x: avgSensory, y: compositeIndex, name: CATEGORY_LABELS[cat] || cat };
      })
    : [];

  // Category interpretation pie data
  const pieData = Object.entries(interpCounts).map(([name, value]) => ({ name, value }));

  // Dunn quadrant heatmap colors (intensity based on value)
  const quadrantMax = report.scores.sensoryQuadrants
    ? Math.max(
        report.scores.sensoryQuadrants.lowRegistration,
        report.scores.sensoryQuadrants.sensationSeeking,
        report.scores.sensoryQuadrants.sensorySensitivity,
        report.scores.sensoryQuadrants.sensationAvoiding
      )
    : 0;
  const getQuadrantColor = (val: number) => {
    if (quadrantMax === 0) return '#e5e7eb';
    const pct = val / quadrantMax;
    if (pct >= 0.8) return '#0d9488';
    if (pct >= 0.6) return '#14b8a6';
    if (pct >= 0.4) return '#5eead4';
    if (pct >= 0.2) return '#99f6e4';
    return '#ccfbf1';
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div>
            <h1>{t('report.title')}</h1>
            <p className={styles.headerMeta}>
              {report.patientName} • {new Date(report.createdAt).toLocaleDateString()}
              {isPreview && ' • '}
              {isPreview && <em>Preview</em>}
            </p>
          </div>
          <div className={styles.headerActions}>
            <button onClick={viewPDF} className={styles.viewPdfBtn} disabled={!!pdfLoading} aria-busy={pdfLoading === 'view'}>
              {pdfLoading === 'view' ? <span className={styles.btnSpinner} aria-hidden /> : null}
              {pdfLoading === 'view' ? t('report.opening') : t('report.viewPdf')}
            </button>
            <button onClick={downloadPDF} className={styles.downloadBtn} disabled={!!pdfLoading} aria-busy={pdfLoading === 'download'}>
              {pdfLoading === 'download' ? <span className={styles.btnSpinner} aria-hidden /> : null}
              {pdfLoading === 'download' ? t('report.downloading') : t('report.downloadPdf')}
            </button>
            {!isPreview && (
              <>
                <button onClick={downloadToolkit} className={styles.viewPdfBtn} disabled={!!pdfLoading} title="Personalized sensory strategies" aria-busy={pdfLoading === 'toolkit'}>
                  {pdfLoading === 'toolkit' ? <span className={styles.btnSpinner} aria-hidden /> : null}
                  {pdfLoading === 'toolkit' ? t('report.downloading') : t('report.toolkitPdf')}
                </button>
                <button onClick={downloadFHIR} className={styles.viewPdfBtn} disabled={!!pdfLoading} title="Export to EHR (FHIR R4)" aria-busy={pdfLoading === 'fhir'}>
                  {pdfLoading === 'fhir' ? <span className={styles.btnSpinner} aria-hidden /> : null}
                  {pdfLoading === 'fhir' ? t('report.exporting') : t('report.exportFhir')}
                </button>
              </>
            )}
            {isPreview && (
              <Link to="/admin" className={styles.viewPdfBtn}>
                Back to Admin
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className={styles.viewToggle}>
        <button
          type="button"
          className={viewMode === 'report' ? styles.viewToggleActive : styles.viewToggleBtn}
          onClick={() => setViewMode('report')}
        >
          {t('report.reportView')}
        </button>
        <button
          type="button"
          className={viewMode === 'graph' ? styles.viewToggleActive : styles.viewToggleBtn}
          onClick={() => setViewMode('graph')}
        >
          {t('report.interactiveGraph')}
        </button>
      </div>

      {viewMode === 'graph' && (
        <section className={styles.graphSection}>
          <h2>{t('report.graphSectionTitle')}</h2>
          <p className={styles.graphIntro}>{t('report.graphSectionIntro')}</p>
          <ReportGraph report={{ scores: report.scores, sentimentScores: report.sentimentScores, additionalScores: report.additionalScores as Record<string, unknown> | null, recommendations: report.recommendations }} />
        </section>
      )}

      {viewMode === 'report' && (
        <>
      {isPreview && (
        <div className={styles.previewBanner}>{t('report.previewBanner')}</div>
      )}
      {/* Prominent clinical flags banner when present */}
      {report.additionalScores?.clinicalFlags && (report.additionalScores.clinicalFlags.suicideRisk || report.additionalScores.clinicalFlags.probablePtsd || report.additionalScores.clinicalFlags.highAce || report.additionalScores.clinicalFlags.combinedAnxietyDepression) && (
        <div className={styles.clinicalFlagsBanner} role="alert">
          <strong>⚠ {t('report.clinicalFlagsTitle')}</strong>
          <ul>
            {report.additionalScores.clinicalFlags.suicideRisk && <li>{(report.additionalScores.clinicalFlags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — assess suicide risk</li>}
            {report.additionalScores.clinicalFlags.probablePtsd && <li>PCL-5 suggests probable PTSD</li>}
            {report.additionalScores.clinicalFlags.highAce && <li>High ACE score — trauma-informed care recommended</li>}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && <li>Combined anxiety and depression</li>}
          </ul>
        </div>
      )}

      <div className={styles.reportLayout}>
        <aside className={styles.reportSidebar}>
          <nav className={styles.toc} aria-label="Report sections">
            <h3 className={styles.tocTitle}>{t('report.contents')}</h3>
            <ul className={styles.tocList}>
              {tocEntries.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className={styles.reportMain}>
      {/* Executive Summary & Clinical Priority first for quick clinician review */}
      {report.recommendations?.clinicalPriority != null && (
        <section id="clinical-priority" className={styles.priorityCard}>
          <h2>{t('report.clinicalPriority')}</h2>
          <div className={styles.priorityBadge} data-level={report.recommendations.clinicalPriorityLabel?.toLowerCase()}>
            {report.recommendations.clinicalPriorityLabel} ({report.recommendations.clinicalPriority}/100)
          </div>
        </section>
      )}

      {report.recommendations && (
        <section id="executive-summary" className={styles.recommendationsCard}>
          <h2>{t('report.executiveSummary')}</h2>
          <p className={styles.executiveSummary}>{report.recommendations.executiveSummary}</p>

          {(report.recommendations.prioritizedRecommendations?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.startHereTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.prioritizedRecommendations.map((rec, i) => (
                  <li key={i} className={i < 3 ? styles.topPriority : undefined}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.keyStrengths?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.keyStrengthsTitle')}</h3>
              <ul className={styles.strengthsList}>
                {report.recommendations.keyStrengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.concerns?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.clinicalConcernsTitle')}</h3>
              <ul className={styles.concernsList}>
                {report.recommendations.concerns.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.treatmentSuggestions?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.treatmentSuggestionsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.treatmentSuggestions.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.nextSteps?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.nextStepsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.nextSteps.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.sensoryInterventions?.length ?? 0) > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.sensoryInterventionsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.sensoryInterventions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.sensoryDomainAnalysis?.length ?? 0) > 0 && (
            <div id="detailed-sensory-domains" className={styles.recommendationBlock}>
              <h3>{t('report.detailedSensoryDomainsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.sensoryDomainAnalysis!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.mentalHealthNarrative?.length ?? 0) > 0 && (
            <div id="detailed-mental-health-narrative" className={styles.recommendationBlock}>
              <h3>{t('report.detailedMentalHealthNarrativeTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.mentalHealthNarrative!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.clinicalSynthesis?.length ?? 0) > 0 && (
            <div id="clinical-synthesis-detail" className={styles.recommendationBlock}>
              <h3>{t('report.clinicalSynthesisTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.clinicalSynthesis!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.functionalImplications?.length ?? 0) > 0 && (
            <div id="functional-implications" className={styles.recommendationBlock}>
              <h3>{t('report.functionalImplicationsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.functionalImplications!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.monitoringAndFollowUp?.length ?? 0) > 0 && (
            <div id="monitoring-follow-up" className={styles.recommendationBlock}>
              <h3>{t('report.monitoringFollowUpTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.monitoringAndFollowUp!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
          {evidenceHasRows ? (
            <p className={styles.evidenceHint}>
              <a href="#questionnaire-responses-explorer">{t('report.responsesTrailExecutiveHint')}</a>
            </p>
          ) : null}
        </section>
      )}

      {!report.recommendations && (
        <section id="executive-summary" className={styles.recommendationsCard}>
          <h2>{t('report.questionnaireResponses')}</h2>
          {evidenceHasRows ? (
            <p className={styles.evidenceHint}>
              <a href="#questionnaire-responses-explorer">{t('report.responsesTrailExecutiveHint')}</a>
            </p>
          ) : null}
        </section>
      )}

      {hasReportIntegrationContent(report.integrationInsights) && report.integrationInsights && (
        <section id="integration-enrichment" className={styles.recommendationsCard}>
          <h2>{t('report.integrationEnrichmentTitle')}</h2>
          <p className={styles.graphIntro}>{t('report.integrationEnrichmentIntro')}</p>
          <p className={styles.graphIntro}>
            <small>{t('report.integrationGeneratedAt', { date: new Date(report.integrationInsights.generatedAt).toLocaleString() })}</small>
          </p>

          {(report.integrationInsights.awellCrossCheck?.phq9 || report.integrationInsights.awellCrossCheck?.gad7) && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.integrationAwellTitle')}</h3>
              <p className={styles.graphIntro}>{t('report.integrationAwellBody')}</p>
              {report.integrationInsights.awellCrossCheck?.phq9 && (
                <ul className={styles.recommendationList}>
                  <li>
                    PHQ-9: {t('report.integrationAwellLine', {
                      ours: report.integrationInsights.awellCrossCheck.phq9.ours,
                      awell: report.integrationInsights.awellCrossCheck.phq9.awell ?? '—',
                      match:
                        report.integrationInsights.awellCrossCheck.phq9.match === true
                          ? t('report.integrationMatchYes')
                          : report.integrationInsights.awellCrossCheck.phq9.match === false
                            ? t('report.integrationMatchNo')
                            : '—',
                    })}
                    {report.integrationInsights.awellCrossCheck.phq9.note
                      ? ` ${report.integrationInsights.awellCrossCheck.phq9.note}`
                      : ''}
                  </li>
                </ul>
              )}
              {report.integrationInsights.awellCrossCheck?.gad7 && (
                <ul className={styles.recommendationList}>
                  <li>
                    GAD-7: {t('report.integrationAwellLine', {
                      ours: report.integrationInsights.awellCrossCheck.gad7.ours,
                      awell: report.integrationInsights.awellCrossCheck.gad7.awell ?? '—',
                      match:
                        report.integrationInsights.awellCrossCheck.gad7.match === true
                          ? t('report.integrationMatchYes')
                          : report.integrationInsights.awellCrossCheck.gad7.match === false
                            ? t('report.integrationMatchNo')
                            : '—',
                    })}
                    {report.integrationInsights.awellCrossCheck.gad7.note
                      ? ` ${report.integrationInsights.awellCrossCheck.gad7.note}`
                      : ''}
                  </li>
                </ul>
              )}
            </div>
          )}

          {report.integrationInsights.harmony && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.integrationHarmonyTitle')}</h3>
              <p className={styles.graphIntro}>{t('report.integrationHarmonyBody')}</p>
              <ul className={styles.recommendationList}>
                {report.integrationInsights.harmony.summaryLines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
              {report.integrationInsights.harmony.error && (
                <p className={styles.error} role="alert">
                  {report.integrationInsights.harmony.error}
                </p>
              )}
            </div>
          )}

          {report.integrationInsights.llm && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.integrationLlmTitle')}</h3>
              <p className={styles.graphIntro}>{t('report.integrationLlmBody')}</p>
              {report.integrationInsights.llm.patientEducation.length > 0 && (
                <ul className={styles.recommendationList}>
                  {report.integrationInsights.llm.patientEducation.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}
              {report.integrationInsights.llm.disclaimer && (
                <p className={styles.graphIntro}>
                  <small>{report.integrationInsights.llm.disclaimer}</small>
                </p>
              )}
              {report.integrationInsights.llm.error && (
                <p className={styles.error} role="alert">
                  {report.integrationInsights.llm.error}
                </p>
              )}
            </div>
          )}

          {report.integrationInsights.vendorRelay && report.integrationInsights.vendorRelay.targets.length > 0 && (
            <div className={styles.recommendationBlock}>
              <h3>{t('report.integrationVendorTitle')}</h3>
              <p className={styles.graphIntro}>{t('report.integrationVendorBody')}</p>
              <ul className={styles.recommendationList}>
                <li>
                  {t('report.integrationVendorStatus', {
                    targets: report.integrationInsights.vendorRelay.targets.join(', '),
                    ok: report.integrationInsights.vendorRelay.allAccepted ? t('report.integrationMatchYes') : t('report.integrationMatchNo'),
                  })}
                </li>
              </ul>
              {report.integrationInsights.vendorRelay.errors?.map((e, i) => (
                <p key={i} className={styles.error}>
                  {e}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      <section id="at-a-glance" className={styles.atGlanceCard}>
        <h2>{t('report.atAGlance')}</h2>
        <div className={styles.atGlanceGrid}>
          {report.scores.sensoryQuadrants && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceSensoryProfile')}</span>
              <span className={styles.atGlanceValue}>{report.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}</span>
            </div>
          )}
          {report.sentimentScores && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceMood')}</span>
              <span className={styles.atGlanceValue}>{report.sentimentScores.moodLabel.charAt(0).toUpperCase() + report.sentimentScores.moodLabel.slice(1)}</span>
            </div>
          )}
          {report.additionalScores?.compositeMentalHealth && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceMentalHealthIndex')}</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.compositeMentalHealth.index}/100</span>
            </div>
          )}
          {report.additionalScores?.phq9 && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlancePhq9')}</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.phq9.total}/27</span>
            </div>
          )}
          {report.additionalScores?.gad7 && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceGad7')}</span>
              <span className={styles.atGlanceValue}>{report.additionalScores.gad7.total}/21</span>
            </div>
          )}
          {report.additionalScores?.clinicalFlags && (report.additionalScores.clinicalFlags.suicideRisk || report.additionalScores.clinicalFlags.probablePtsd || report.additionalScores.clinicalFlags.highAce) && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceClinicalFlags')}</span>
              <span className={styles.atGlanceValue}>{t('report.atGlanceSeeBelow')}</span>
            </div>
          )}
        </div>
      </section>

      {evidenceHasRows ? (
        <section id="questionnaire-responses-explorer" className={styles.recommendationsCard}>
          <QuestionnaireResponsesExplorer evidence={responseEvidence} />
        </section>
      ) : null}

      <section id="profile-summary" className={styles.summaryCard}>
        <h2>{t('report.profileSummary')}</h2>
        <p className={styles.summaryInterpretation}>{primaryInterpretation}</p>
        {categories.length > 0 && evidenceHasRows ? (
          <p className={styles.evidenceHint}>
            <a href="#questionnaire-responses-explorer">{t('report.evidenceSeeResponsesTrail')}</a>
          </p>
        ) : null}
        {topCategoryPatterns.length > 0 && (
          <div className={styles.notablePatterns}>
            <p className={styles.notablePatternsTitle}>{t('report.notableCategories')}</p>
            <ul className={styles.notablePatternsList}>
              {topCategoryPatterns.map((row) => (
                <li key={row.cat}>
                  <strong>{CATEGORY_LABELS[row.cat] || row.cat}</strong>
                  {' — '}
                  {row.interpretation}
                  <span className={styles.notablePatternsScores}>
                    {' '}
                    (
                    {t('report.categorySeekingAvoidance', {
                      seek: row.seekingNormalized,
                      avoid: row.avoidanceNormalized,
                    })}
                    )
                  </span>
                  <SupportingAnswers
                    rows={(responseEvidence.sensoryByCategory[row.cat] ?? []).map((e) => ({
                      questionText: e.questionText,
                      answerLabel: e.responseLabel,
                      meta:
                        e.scoringType === 'SEEKING'
                          ? t('report.scoringSeeking')
                          : e.scoringType === 'AVOIDANCE'
                            ? t('report.scoringAvoidance')
                            : e.scoringType,
                      rationale: e.rationale,
                    }))}
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className={styles.summaryHint}>{t('report.profileSummaryBody1')}</p>
        <p className={styles.summaryHint}>{t('report.profileSummaryBody2')}</p>
      </section>

      {report.scores.sensoryQuadrants && (
        <section id="sensory-quadrant" className={styles.sentimentCard}>
          <h2>{t('report.sensoryQuadrantModelTitle')}</h2>
          <p className={styles.sectionIntro}>{t('report.sensoryQuadrantIntro')}</p>
          <div className={styles.quadrantHeatmap}>
            <div className={styles.quadrantHeatmapRow}>
              <div className={styles.quadrantHeatmapCell} style={{ backgroundColor: getQuadrantColor(report.scores.sensoryQuadrants.lowRegistration) }}>
                <span className={styles.quadrantLabel}>Low Registration</span>
                <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.lowRegistration}</span>
                <span className={styles.quadrantHint}>High threshold, passive</span>
              </div>
              <div className={styles.quadrantHeatmapCell} style={{ backgroundColor: getQuadrantColor(report.scores.sensoryQuadrants.sensationSeeking) }}>
                <span className={styles.quadrantLabel}>Sensation Seeking</span>
                <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensationSeeking}</span>
                <span className={styles.quadrantHint}>High threshold, active</span>
              </div>
            </div>
            <div className={styles.quadrantHeatmapRow}>
              <div className={styles.quadrantHeatmapCell} style={{ backgroundColor: getQuadrantColor(report.scores.sensoryQuadrants.sensorySensitivity) }}>
                <span className={styles.quadrantLabel}>Sensory Sensitivity</span>
                <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensorySensitivity}</span>
                <span className={styles.quadrantHint}>Low threshold, passive</span>
              </div>
              <div className={styles.quadrantHeatmapCell} style={{ backgroundColor: getQuadrantColor(report.scores.sensoryQuadrants.sensationAvoiding) }}>
                <span className={styles.quadrantLabel}>Sensation Avoiding</span>
                <span className={styles.quadrantValue}>{report.scores.sensoryQuadrants.sensationAvoiding}</span>
                <span className={styles.quadrantHint}>Low threshold, active</span>
              </div>
            </div>
          </div>
          <p className={styles.sentimentInterpretation}>{report.scores.sensoryQuadrants.interpretation}</p>
          {evidenceHasRows ? (
            <p className={styles.evidenceHint}>
              <a href="#questionnaire-responses-explorer">{t('report.evidenceSeeResponsesTrail')}</a>
            </p>
          ) : null}
        </section>
      )}

      {report.additionalScores?.sensoryMentalHealthCorrelation && (
        <section id="sensory-mental-health" className={styles.sentimentCard}>
          <h2>{t('report.sensoryMentalHealthCorrelationTitle')}</h2>
          <p className={styles.sentimentInterpretation}>{report.additionalScores.sensoryMentalHealthCorrelation.summary}</p>
          {report.additionalScores.sensoryMentalHealthCorrelation.insights &&
            report.additionalScores.sensoryMentalHealthCorrelation.insights.length > 0 && (
              <div className={styles.correlationInsights}>
                <h3 className={styles.correlationInsightsTitle}>{t('report.sensoryMentalHealthInsights')}</h3>
                <ul className={styles.correlationInsightsList}>
                  {report.additionalScores.sensoryMentalHealthCorrelation.insights.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          {evidenceHasRows ? (
            <p className={styles.evidenceHint}>
              <a href="#questionnaire-responses-explorer">{t('report.evidenceSeeResponsesTrail')}</a>
            </p>
          ) : null}
        </section>
      )}

      {report.sentimentScores && (
        <section id="mood-assessment" className={styles.sentimentCard}>
          <h2>{t('report.moodAssessment')}</h2>
          <p className={styles.sentimentLabel}>
            Overall mood: <strong>{report.sentimentScores.moodLabel.charAt(0).toUpperCase() + report.sentimentScores.moodLabel.slice(1)}</strong>
          </p>
          <p className={styles.sentimentInterpretation}>Interpretation: {report.sentimentScores.interpretation}</p>
          <p className={styles.summaryHint}>{report.sentimentScores.summary}</p>
          <SupportingAnswers
            rows={responseEvidence.moodAnswers.map((m) => ({
              questionText: m.questionText,
              answerLabel: m.valueLabel,
              rationale: m.rationale,
            }))}
          />
        </section>
      )}

      {report.additionalScores?.compositeMentalHealth && (
        <section id="composite-mental-health" className={styles.compositeCard}>
          <h2>{t('report.compositeMentalHealthTitle')}</h2>
          <div className={styles.gaugeContainer}>
            <div className={styles.gaugeTrack}>
              <div
                className={styles.gaugeFill}
                style={{
                  width: `${report.additionalScores.compositeMentalHealth.index}%`,
                  backgroundColor: report.additionalScores.compositeMentalHealth.index >= 70 ? '#0d9488' : report.additionalScores.compositeMentalHealth.index < 40 ? '#dc2626' : '#f59e0b',
                }}
              />
            </div>
            <p className={styles.gaugeLabel}>{report.additionalScores.compositeMentalHealth.index} / 100</p>
          </div>
          <p className={styles.sentimentInterpretation}>{report.additionalScores.compositeMentalHealth.interpretation}</p>
          <p className={styles.summaryHint}>Based on: {report.additionalScores.compositeMentalHealth.components.join(', ')}</p>
          <SupportingAnswers
            rows={report.additionalScores.compositeMentalHealth.components.flatMap((comp) => {
              const aid = comp.toLowerCase();
              const items = responseEvidence.standardizedByAssessment[aid] ?? [];
              return items.map((e) => ({
                questionText: e.questionText,
                answerLabel: e.valueLabel,
                meta: `${comp}: ${t('report.rawValue')} ${e.value}`,
                rationale: e.rationale,
              }));
            })}
          />
        </section>
      )}

      {report.additionalScores?.clinicalFlags && (report.additionalScores.clinicalFlags.suicideRisk || report.additionalScores.clinicalFlags.probablePtsd || report.additionalScores.clinicalFlags.highAce || report.additionalScores.clinicalFlags.combinedAnxietyDepression) && (
        <section id="clinical-flags" className={styles.flagsCard}>
          <h2>{t('report.clinicalFlagsDashboardTitle')}</h2>
          <div className={styles.flagsDashboard}>
            {report.additionalScores.clinicalFlags.suicideRisk && <div className={styles.flagItem} data-status="critical"><span className={styles.flagDot} /> Suicide risk</div>}
            {report.additionalScores.clinicalFlags.probablePtsd && <div className={styles.flagItem} data-status="high"><span className={styles.flagDot} /> Probable PTSD</div>}
            {report.additionalScores.clinicalFlags.highAce && <div className={styles.flagItem} data-status="high"><span className={styles.flagDot} /> High ACE</div>}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && <div className={styles.flagItem} data-status="moderate"><span className={styles.flagDot} /> Combined anxiety/depression</div>}
          </div>
          <ul className={styles.flagsList}>
            {report.additionalScores.clinicalFlags.suicideRisk && <li>{(report.additionalScores.clinicalFlags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — assess suicide risk</li>}
            {report.additionalScores.clinicalFlags.probablePtsd && <li>PCL-5 suggests probable PTSD — consider diagnostic assessment</li>}
            {report.additionalScores.clinicalFlags.highAce && <li>High ACE score — trauma-informed care may be beneficial</li>}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && <li>Combined anxiety and depression — comprehensive assessment recommended</li>}
          </ul>
        </section>
      )}

      {report.additionalScores && Object.keys(report.additionalScores).filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).length > 0 && (
        <CollapsibleSection
          id="detailed-assessments"
          title={t('report.detailedAssessments')}
          intro={t('report.detailedAssessmentsIntro')}
          sectionClassName={styles.detailedAssessmentsCard}
        >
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
                {key === 'aq10' && (
                  <p className={styles.assessmentCutoffs}>Score ≥6 suggests referral for specialist autism assessment (NICE guideline). Screening tool only; not diagnostic.</p>
                )}
                {key === 'isi' && (
                  <p className={styles.assessmentCutoffs}>0–7 none; 8–14 subthreshold; 15–21 clinical (moderate); 22–28 clinical (severe).</p>
                )}
                {key === 'phq2' && (
                  <p className={styles.assessmentCutoffs}>≥3 suggests follow-up with full PHQ-9.</p>
                )}
                {key === 'gad2' && (
                  <p className={styles.assessmentCutoffs}>≥3 suggests follow-up with full GAD-7.</p>
                )}
                {key === 'catq' && (
                  <p className={styles.assessmentCutoffs}>≥100 suggests significant camouflaging. Complements AQ-10.</p>
                )}
                {key === 'raads14' && (
                  <p className={styles.assessmentCutoffs}>≥14 suggests referral for autism assessment. 97% sensitivity.</p>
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
                <SupportingAnswers
                  rows={(responseEvidence.standardizedByAssessment[key] ?? []).map((e) => ({
                    questionText: e.questionText,
                    answerLabel: e.valueLabel,
                    meta: `${t('report.rawValue')}: ${e.value}`,
                    rationale: e.rationale,
                  }))}
                />
              </div>
            );
          })}
        </CollapsibleSection>
      )}

      <CollapsibleSection
        id="charts"
        title={t('report.charts')}
        intro={t('report.chartsIntro')}
        defaultExpanded={false}
        sectionClassName={styles.chartsCollapsible}
        contentClassName={styles.chartsCollapsibleContent}
      >
        <div className={styles.chartsGrid}>
          <section className={styles.section} aria-labelledby="radar-chart-title">
            <h3 className={styles.chartBlockTitle} id="radar-chart-title">
              {t('report.radarChartTitle')}
            </h3>
            <div className={styles.chart} role="img" aria-label="Sensory seeking and avoidance by category as a radar chart">
              {radarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="Seeking" dataKey="seeking" stroke="#0d9488" fill="#0d9488" fillOpacity={0.5} />
                    <Radar name="Avoidance" dataKey="avoidance" stroke="#b91c1c" fill="#b91c1c" fillOpacity={0.3} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p className={styles.chartEmpty}>No sensory category data available for this chart.</p>
              )}
            </div>
          </section>

          <section className={styles.section} aria-labelledby="bar-chart-title">
            <h3 className={styles.chartBlockTitle} id="bar-chart-title">
              {t('report.barChartTitle')}
            </h3>
            <div className={styles.chart} role="img" aria-label="Seeking and avoidance scores by sensory category as horizontal bars">
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={barData} layout="vertical" margin={{ left: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" width={70} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Seeking" fill="#0d9488" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="Avoidance" fill="#b91c1c" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className={styles.chartEmpty}>No sensory category data available for this chart.</p>
              )}
            </div>
          </section>

          {mentalHealthChartData.length > 0 ? (
            <section className={styles.section} aria-labelledby="mental-health-chart-title">
              <h3 className={styles.chartBlockTitle} id="mental-health-chart-title">
                {t('report.mentalHealthChartTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.mentalHealthChartIntro')}</p>
              <div className={styles.chart} role="img" aria-label="Mental health scores comparison across assessments">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={mentalHealthChartData} layout="vertical" margin={{ left: 90 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" width={80} />
                    <Tooltip formatter={(v: number) => [`${v}%`, 'Score']} />
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                      {mentalHealthChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className={styles.chartFootnote}>{t('report.mentalHealthChartNote')}</p>
            </section>
          ) : null}

          {pieData.length > 0 ? (
            <section className={styles.section} aria-labelledby="interpretation-bars-title">
              <h3 className={styles.chartBlockTitle} id="interpretation-bars-title">
                {t('report.interpretationDistributionTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.interpretationDistributionIntro')}</p>
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height={Math.max(220, pieData.length * 36)}>
                  <BarChart data={pieData} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={200} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#14b8a6" radius={[0, 4, 4, 0]}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={['#14b8a6', '#5eead4', '#99f6e4', '#ccfbf1', '#0d9488'][i % 5]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          ) : null}

          {scatterData.length > 0 ? (
            <section className={styles.section} aria-labelledby="scatter-chart-title">
              <h3 className={styles.chartBlockTitle} id="scatter-chart-title">
                {t('report.scatterChartTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.scatterChartIntro')}</p>
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height={320}>
                  <ScatterChart margin={{ top: 12, right: 16, bottom: 48, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      dataKey="x"
                      domain={[0, 100]}
                      label={{ value: t('report.scatterAxisSensory'), position: 'bottom', offset: 28 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      domain={[0, 100]}
                      label={{ value: t('report.scatterAxisMentalHealth'), angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                    <Scatter name="Categories" data={scatterData} fill="#14b8a6" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </section>
          ) : null}

          {as?.eq5d?.dimensions && Object.keys(as.eq5d.dimensions).length > 0 ? (
            <section className={styles.section} aria-labelledby="eq5d-chart-title">
              <h3 className={styles.chartBlockTitle} id="eq5d-chart-title">
                {t('report.eq5dChartTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.eq5dChartIntro')}</p>
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={Object.entries(as.eq5d.dimensions).map(([k, v]) => ({ name: k.replace(/([A-Z])/g, ' $1').trim(), value: v }))}
                    layout="vertical"
                    margin={{ left: 100 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[1, 5]} />
                    <YAxis type="category" dataKey="name" width={90} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#0d9488" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          ) : null}
        </div>
      </CollapsibleSection>

      {report.followUpResponses && report.followUpResponses.length > 0 && (
        <section id="patient-context" className={styles.section}>
          <h2>{t('report.patientCommentsTitle')}</h2>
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

      <CollapsibleSection
        id="category-breakdown"
        title={t('report.categoryBreakdown')}
        intro={t('report.categoryBreakdownIntro')}
        sectionClassName={styles.section}
      >
        <div className={styles.breakdown}>
          {categories.map((cat) => {
            const c = report.scores.categories[cat];
            return (
              <div key={cat} className={styles.categoryCard}>
                <h3>{CATEGORY_LABELS[cat] || cat}</h3>
                <p className={styles.interpretation}>{c.interpretation}</p>
                <SupportingAnswers
                  rows={(responseEvidence.sensoryByCategory[cat] ?? []).map((e) => ({
                    questionText: e.questionText,
                    answerLabel: e.responseLabel,
                    meta:
                      e.scoringType === 'SEEKING'
                        ? t('report.scoringSeeking')
                        : e.scoringType === 'AVOIDANCE'
                          ? t('report.scoringAvoidance')
                          : e.scoringType,
                    rationale: e.rationale,
                  }))}
                />
                <div className={styles.scores}>
                  <span>Seeking: {c.seekingNormalized}%</span>
                  <span>Avoidance: {c.avoidanceNormalized}%</span>
                </div>
                <p className={styles.categoryDetail}>
                  {c.seekingNormalized >= 70 ? 'High seeking — may benefit from structured sensory input opportunities.' : c.seekingNormalized >= 40 ? 'Moderate seeking.' : 'Lower seeking.'}
                  {' '}
                  {c.avoidanceNormalized >= 70 ? 'High avoidance — consider reducing intensity and offering choice.' : c.avoidanceNormalized >= 40 ? 'Moderate avoidance.' : 'Lower avoidance.'}
                </p>
                <p className={styles.categoryClinical}>
                  {cat === 'AUDITORY' && 'Clinical note: Auditory sensitivity is common in autism and anxiety. Consider noise-cancelling options, quiet spaces, and advance notice of loud events.'}
                  {cat === 'TACTILE' && 'Clinical note: Tactile preferences affect clothing, self-care, and social touch. Respect boundaries; offer choice in textures.'}
                  {cat === 'PROPRIOCEPTIVE' && 'Clinical note: Proprioceptive input (deep pressure, heavy work) can be regulating. Consider weighted items, compression, movement breaks.'}
                  {cat === 'VESTIBULAR' && 'Clinical note: Vestibular sensitivity affects balance and motion tolerance. Gradual exposure; avoid sudden changes.'}
                  {cat === 'VISUAL' && 'Clinical note: Visual preferences affect lighting, clutter, and screen use. Reduce glare; offer dimmer options.'}
                  {cat === 'OLFACTORY' && 'Clinical note: Scent sensitivity can trigger avoidance or migraines. Use unscented products; control ventilation.'}
                  {cat === 'GUSTATORY' && 'Clinical note: Taste preferences affect nutrition and social eating. No pressure; gradual exposure if desired.'}
                </p>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      <section id="patient-summary" className={styles.patientSummaryCard}>
        <div className={styles.patientSummaryHeader}>
          <h2>{t('report.patientFriendlyTitle')}</h2>
          <button
            type="button"
            className={styles.copyBtn}
            onClick={() => {
              const text = [
                report.scores.sensoryQuadrants ? `Your sensory profile: You tend to ${report.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').toLowerCase().trim()} sensory input.` : 'See the full report for details.',
                report.sentimentScores && `Current mood: ${report.sentimentScores.moodLabel}.`,
                report.recommendations?.keyStrengths?.length ? `Strengths: ${report.recommendations.keyStrengths.slice(0, 2).join('. ')}` : null,
                report.recommendations?.sensoryInterventions?.length ? `Suggested strategies: ${report.recommendations.sensoryInterventions.slice(0, 3).join(' ')}` : null,
              ].filter(Boolean).join('\n\n');
              navigator.clipboard.writeText(text).then(() => setCopySuccess(true), () => setCopySuccess(false));
              setTimeout(() => setCopySuccess(null), 2000);
            }}
          >
            {copySuccess === true ? t('report.copied') : copySuccess === false ? t('report.copyFailed') : t('report.copySummary')}
          </button>
        </div>
        <p className={styles.sectionIntro}>{t('report.patientFriendlyIntro')}</p>
        <div className={styles.patientSummaryContent}>
          <p>
            <strong>{t('report.patientSensoryLabel')}</strong>{' '}
            {report.scores.sensoryQuadrants
              ? `You tend to ${report.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').toLowerCase().trim()} sensory input.`
              : 'See the full report for details.'}
          </p>
          {report.sentimentScores && (
            <p>
              <strong>{t('report.patientMoodLabel')}</strong> {report.sentimentScores.moodLabel}.
            </p>
          )}
          {report.recommendations?.keyStrengths && report.recommendations.keyStrengths.length > 0 && (
            <p>
              <strong>{t('report.patientStrengthsLabel')}</strong> {report.recommendations.keyStrengths.slice(0, 2).join('. ')}
            </p>
          )}
          {report.recommendations?.sensoryInterventions && report.recommendations.sensoryInterventions.length > 0 && (
            <p>
              <strong>{t('report.patientStrategiesLabel')}</strong> {report.recommendations.sensoryInterventions.slice(0, 3).join(' ')}
            </p>
          )}
        </div>
      </section>

      <CollapsibleSection
        id="understanding-scores"
        title={t('report.understandingScores')}
        intro={t('report.understandingScoresIntro')}
        defaultExpanded={false}
        sectionClassName={styles.section}
        contentClassName={styles.collapsibleReferenceContent}
      >
        <div className={styles.detailBlock}>
          <h3 className={styles.detailBlockTitle}>{t('report.understandingSeekingTitle')}</h3>
          <p>{t('report.understandingSeekingBody')}</p>
        </div>
        <div className={styles.detailBlock}>
          <h3 className={styles.detailBlockTitle}>{t('report.understandingDunnTitle')}</h3>
          <p>{t('report.understandingDunnBody')}</p>
        </div>
        {showMentalHealthUnderstanding ? (
          <div className={styles.detailBlock}>
            <h3 className={styles.detailBlockTitle}>{t('report.understandingMentalHealthTitle')}</h3>
            <p>{t('report.understandingMentalHealthBody')}</p>
          </div>
        ) : null}
      </CollapsibleSection>

      <CollapsibleSection
        id="communication"
        title={t('report.communicationPageTitle')}
        intro={t('report.communicationIntro')}
        defaultExpanded={false}
        sectionClassName={styles.communicationCard}
        contentClassName={styles.collapsibleReferenceContent}
      >
        <ul className={styles.communicationList}>
          {communicationList.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </CollapsibleSection>

      <CollapsibleSection
        id="resources"
        title={t('report.resources')}
        intro={t('report.resourcesIntro')}
        defaultExpanded={false}
        sectionClassName={styles.section}
        contentClassName={styles.collapsibleReferenceContent}
      >
        <ul className={styles.resourcesList}>
          {resourceCitationsList.map((cite, i) => (
            <li key={i}>{cite}</li>
          ))}
        </ul>
      </CollapsibleSection>

      <footer id="report-document-footer" className={styles.reportDocumentFooter}>
        <h2 className={styles.reportDocumentFooterTitle}>{t('report.documentFooterTitle')}</h2>
        {assessmentBatteryLine ? (
          <p className={styles.reportDocumentFooterLine}>
            <strong>{t('report.footerBattery')}:</strong> {assessmentBatteryLine}
          </p>
        ) : null}
        {report.questionnaireCompletedAt ? (
          <p className={styles.reportDocumentFooterLine}>
            <strong>{t('report.footerCompleted')}:</strong>{' '}
            {new Date(report.questionnaireCompletedAt).toLocaleString()}
          </p>
        ) : (
          <p className={styles.reportDocumentFooterLine}>
            <strong>{t('report.reportGenerated')}:</strong> {new Date(report.createdAt).toLocaleString()}
          </p>
        )}
        <p className={styles.reportDocumentFooterLine}>{t('report.footerDisclaimer')}</p>
        <p className={styles.reportDocumentFooterMuted}>{t('report.footerCutoffs')}</p>
      </footer>

        </main>
      </div>

        </>
      )}

      {!isPreview && (report.therapistNotes?.length || canAddNotes) && (
        <section id="therapist-notes" className={styles.section}>
          <h2>{t('report.therapistNotes')}</h2>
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
                placeholder={t('report.notePlaceholder')}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                rows={3}
                className={styles.noteInput}
              />
              <button type="submit" disabled={addingNote || !newNote.trim()}>
                {addingNote ? t('report.addingNote') : t('report.addNote')}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
