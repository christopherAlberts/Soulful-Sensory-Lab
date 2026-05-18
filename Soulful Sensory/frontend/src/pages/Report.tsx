import { useCallback, useEffect, useMemo, useState } from 'react';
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
  ComposedChart,
  Line,
  LineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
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
import { ASSESSMENT_IDS, ASSESSMENT_TYPES } from '../config/assessments';
import { sensoryScoringTypeLabel } from '../utils/sensoryScoringTypeLabel';
import styles from './Report.module.css';

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

type SensoryGraphId =
  | 'quadrantHeatmap'
  | 'radarProfile'
  | 'seekingAvoidanceBars'
  | 'stackedCategoryDistribution'
  | 'mentalHealthComparison'
  | 'interpretationDistribution'
  | 'sensoryMentalHealthScatter'
  | 'severityMatrixBubble'
  | 'triggerPareto'
  | 'profileCards'
  | 'iconSummaryStrip'
  | 'bodyMap'
  | 'timeSensoryHeatmap'
  | 'prePostIntervention'
  | 'sensoryTrendLines';

const SENSORY_GRAPH_OPTIONS: Array<{
  id: SensoryGraphId;
  titleKey: string;
  descriptionKey: string;
}> = [
  {
    id: 'quadrantHeatmap',
    titleKey: 'report.graphOptionQuadrantHeatmapTitle',
    descriptionKey: 'report.graphOptionQuadrantHeatmapDesc',
  },
  { id: 'radarProfile', titleKey: 'report.graphOptionRadarTitle', descriptionKey: 'report.graphOptionRadarDesc' },
  {
    id: 'seekingAvoidanceBars',
    titleKey: 'report.graphOptionBarsTitle',
    descriptionKey: 'report.graphOptionBarsDesc',
  },
  {
    id: 'stackedCategoryDistribution',
    titleKey: 'report.graphOptionStackedTitle',
    descriptionKey: 'report.graphOptionStackedDesc',
  },
  {
    id: 'mentalHealthComparison',
    titleKey: 'report.graphOptionMentalHealthTitle',
    descriptionKey: 'report.graphOptionMentalHealthDesc',
  },
  {
    id: 'interpretationDistribution',
    titleKey: 'report.graphOptionInterpretationTitle',
    descriptionKey: 'report.graphOptionInterpretationDesc',
  },
  {
    id: 'sensoryMentalHealthScatter',
    titleKey: 'report.graphOptionScatterTitle',
    descriptionKey: 'report.graphOptionScatterDesc',
  },
  {
    id: 'severityMatrixBubble',
    titleKey: 'report.graphOptionSeverityTitle',
    descriptionKey: 'report.graphOptionSeverityDesc',
  },
  {
    id: 'triggerPareto',
    titleKey: 'report.graphOptionParetoTitle',
    descriptionKey: 'report.graphOptionParetoDesc',
  },
  {
    id: 'profileCards',
    titleKey: 'report.graphOptionProfileCardsTitle',
    descriptionKey: 'report.graphOptionProfileCardsDesc',
  },
  {
    id: 'iconSummaryStrip',
    titleKey: 'report.graphOptionSummaryStripTitle',
    descriptionKey: 'report.graphOptionSummaryStripDesc',
  },
  { id: 'bodyMap', titleKey: 'report.graphOptionBodyMapTitle', descriptionKey: 'report.graphOptionBodyMapDesc' },
  {
    id: 'timeSensoryHeatmap',
    titleKey: 'report.graphOptionTimeHeatmapTitle',
    descriptionKey: 'report.graphOptionTimeHeatmapDesc',
  },
  {
    id: 'prePostIntervention',
    titleKey: 'report.graphOptionPrePostTitle',
    descriptionKey: 'report.graphOptionPrePostDesc',
  },
  {
    id: 'sensoryTrendLines',
    titleKey: 'report.graphOptionTrendLinesTitle',
    descriptionKey: 'report.graphOptionTrendLinesDesc',
  },
];

const DEFAULT_SENSORY_GRAPHS: SensoryGraphId[] = SENSORY_GRAPH_OPTIONS.map((option) => option.id);
const SENSORY_GRAPH_STORAGE_KEY = 'ss:report:sensoryGraphs';

function normalizeSensoryGraphSelection(raw: unknown): SensoryGraphId[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is SensoryGraphId => SENSORY_GRAPH_OPTIONS.some((opt) => opt.id === id));
}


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
  ace?: { total: number; interpretation: string; interpretationText: string };
  clinicalFlags?: {
    suicideRisk?: boolean;
    highAce?: boolean;
    combinedAnxietyDepression?: boolean;
    provisionalPtsdScreen?: boolean;
  };
  compositeMentalHealth?: { index: number; components: string[]; interpretation: string };
  sensoryMentalHealthCorrelation?: { insights?: string[]; summary: string };
}

interface BibliographyEntry {
  id: string;
  citation: string;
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
  reportEducationalNotes?: string[];
  /** In-text citations use [1]…[n] matching academicReferenceList order. */
  clinicalDiscussionParagraphs?: string[];
  academicReferenceList?: BibliographyEntry[];
}

export type ReportIntegrationInsights = {
  generatedAt: string;
  awellCrossCheck?: {
    phq9?: { ours: number; awell: number | null; match: boolean | null; interpretation?: string | null; note?: string };
    gad7?: { ours: number; awell: number | null; match: boolean | null; interpretation?: string | null; note?: string };
  };
  harmony?: { summaryLines: string[]; error?: string };
  llm?: {
    patientEducation: string[];
    howMeasuresConnect?: string[];
    followUpDiscussionPrompts?: string[];
    literatureInformedParagraphs?: string[];
    disclaimer: string;
    error?: string;
  };
  vendorRelay?: { targets: string[]; allAccepted: boolean; errors?: string[] };
};

function hasReportIntegrationContent(ins: ReportIntegrationInsights | null | undefined): boolean {
  if (!ins) return false;
  if (ins.awellCrossCheck?.phq9 || ins.awellCrossCheck?.gad7) return true;
  if (ins.harmony && (ins.harmony.summaryLines?.length || ins.harmony.error)) return true;
  if (
    ins.llm &&
    (ins.llm.patientEducation?.length ||
      ins.llm.howMeasuresConnect?.length ||
      ins.llm.followUpDiscussionPrompts?.length ||
      ins.llm.literatureInformedParagraphs?.length ||
      ins.llm.error)
  )
    return true;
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
  ace: { label: 'ACE (Trauma)', format: (s) => `Score: ${s.total} / 10` },
  aq10: { label: 'AQ-10 (Autism Screening)', format: (s) => `Score: ${s.total} / 10${s.suggestReferral ? ' • Referral suggested' : ''}` },
  isi: { label: 'ISI (Insomnia)', format: (s) => `Score: ${s.total} / 28` },
  phq2: { label: 'PHQ-2 (Depression Brief)', format: (s) => `Score: ${s.total} / 6` },
  gad2: { label: 'GAD-2 (Anxiety Brief)', format: (s) => `Score: ${s.total} / 6` },
  catq: { label: 'CAT-Q (Camouflaging)', format: (s) => `Total: ${s.total} | Compensation: ${s.compensation} | Masking: ${s.masking} | Assimilation: ${s.assimilation}` },
  raads14: { label: 'RAADS-14 (Autism)', format: (s) => `Score: ${s.total} / 42${s.suggestReferral ? ' • Referral suggested' : ''}` },
  spsq10: { label: 'SPSQ-10 (Sensitivity)', format: (s) => `Score: ${s.total} / 60` },
  overload: { label: 'Sensory Overload', format: (s) => `Score: ${s.total} / 20` },
  spq35: { label: 'SPQ-35 (Sensory Perception)', format: (s) => `Score: ${s.total} / 35` },
  intero: { label: 'Interoception', format: (s) => `Score: ${s.total} / 30` },
  burnout: { label: 'Burnout Brief', format: (s) => `Score: ${s.total} / 30` },
  cesd20: { label: 'CES-D (Depression)', format: (s) => `Score: ${s.total} / 60` },
  tipi: {
    label: 'TIPI (Big Five)',
    format: (s) =>
      `E ${Number(s.extraversion).toFixed(1)}, A ${Number(s.agreeableness).toFixed(1)}, C ${Number(s.conscientiousness).toFixed(1)}, ES ${Number(s.emotionalStability).toFixed(1)}, O ${Number(s.openness).toFixed(1)} (1–7)`,
  },
  pcptsd5: {
    label: 'PC-PTSD-5',
    format: (s) =>
      s.traumaExposed && s.symptomSum != null
        ? `Symptom sum: ${s.symptomSum} / 20${s.provisionalPtsd ? ' • Provisional positive' : ''}`
        : 'Trauma screen not endorsed',
  },
  audit10: { label: 'AUDIT (Alcohol, full)', format: (s) => `Score: ${s.total} / 40 (${s.zone})` },
  minipip20: {
    label: 'Mini-IPIP (Big Five)',
    format: (s) =>
      `E ${Number(s.extraversion).toFixed(2)}, A ${Number(s.agreeableness).toFixed(2)}, C ${Number(s.conscientiousness).toFixed(2)}, N ${Number(s.neuroticism).toFixed(2)}, O ${Number(s.openness).toFixed(2)} (1–5 means)`,
  },
  phq15: { label: 'PHQ-15 (Somatic)', format: (s) => `Score: ${s.total} / 30` },
  pss10: { label: 'PSS-10 (Stress)', format: (s) => `Score: ${s.total} / 40 (${s.interpretation})` },
};

type ReportAuditMeta = {
  questionnaireSchemaVersion: string;
  apiVersion: string;
  batteryFingerprint: string;
  questionnaireResponseId: string;
};

type ReportHistoryRow = {
  id: string;
  createdAt: string;
  dominantQuadrant: string;
  compositeMentalHealthIndex: number | null;
  clinicalPriority: number | null;
  phq9Total: number | null;
  gad7Total: number | null;
  who5Index: number | null;
};

type ReportCompareResponse = {
  baseline: { id: string; createdAt: string };
  current: { id: string; createdAt: string };
  patientName: string;
  comparison: Record<string, { baseline: number | string; current: number | string; change: string }>;
};

type ReportData = {
  id?: string;
  patientProfileId?: string;
  questionnaireResponseId?: string;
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
  reportVisibleGraphs?: SensoryGraphId[];
  auditMeta?: ReportAuditMeta | null;
};

export interface ReportProps {
  previewReport?: ReportData | null;
  previewAssessments?: string;
}

function TrendRow({
  label,
  history,
  accessor,
}: {
  label: string;
  history: ReportHistoryRow[];
  accessor: (h: ReportHistoryRow) => number | null;
}) {
  const nums = history.map((h) => accessor(h)).filter((x): x is number => x != null);
  if (nums.length < 2) return null;
  const hi = Math.max(...nums);
  const lo = Math.min(...nums);
  return (
    <div className={styles.trendRow}>
      <span className={styles.trendRowLabel}>{label}</span>
      <div className={styles.trendBars} role="img" aria-label={label}>
        {history.map((h) => {
          const v = accessor(h);
          if (v == null) {
            return (
              <span key={h.id} className={styles.trendBarEmpty}>
                ·
              </span>
            );
          }
          const pct = hi === lo ? 50 : ((v - lo) / (hi - lo)) * 100;
          return (
            <div
              key={h.id}
              className={styles.trendBarCol}
              title={`${new Date(h.createdAt).toLocaleDateString()}: ${v}`}
            >
              <div className={styles.trendBarFill} style={{ height: `${Math.max(14, pct)}%` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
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
  const [summaryPreset, setSummaryPreset] = useState<'patient' | 'clinical' | 'ehr'>('patient');
  const [summaryCopyStatus, setSummaryCopyStatus] = useState<boolean | null>(null);
  const [showMentalHealthTable, setShowMentalHealthTable] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [responsesUrlFilter, setResponsesUrlFilter] = useState<string | undefined>(undefined);
  const [clinicalCopyStatus, setClinicalCopyStatus] = useState<boolean | null>(null);
  const [clinicalOnlyState, setClinicalOnlyState] = useState(() => {
    try {
      return localStorage.getItem('ss:report:clinicalOnly') === '1';
    } catch {
      return false;
    }
  });
  const [reportPack, setReportPack] = useState<'full' | 'clinical' | 'education'>(() => {
    try {
      const v = localStorage.getItem('ss:report:pack');
      if (v === 'clinical' || v === 'education') return v;
    } catch {
      /* ignore */
    }
    return 'full';
  });
  const [tocFilter, setTocFilter] = useState('');
  const [activeTocId, setActiveTocId] = useState<string | null>(null);
  const [showMobileToc, setShowMobileToc] = useState(false);
  const [history, setHistory] = useState<ReportHistoryRow[]>([]);
  const [compare, setCompare] = useState<ReportCompareResponse | null>(null);
  const [compareError, setCompareError] = useState(false);
  const [ehrCopyOk, setEhrCopyOk] = useState<boolean | null>(null);
  const [selectedSensoryGraphs, setSelectedSensoryGraphs] = useState<SensoryGraphId[]>(() => {
    try {
      const raw = localStorage.getItem(SENSORY_GRAPH_STORAGE_KEY);
      if (!raw) return DEFAULT_SENSORY_GRAPHS;
      const selected = normalizeSensoryGraphSelection(JSON.parse(raw));
      return selected.length > 0 ? selected : DEFAULT_SENSORY_GRAPHS;
    } catch {
      return DEFAULT_SENSORY_GRAPHS;
    }
  });

  const setClinicalOnly = (v: boolean) => {
    setClinicalOnlyState(v);
    try {
      localStorage.setItem('ss:report:clinicalOnly', v ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const clinicalOnly = clinicalOnlyState;

  useEffect(() => {
    try {
      localStorage.setItem('ss:report:pack', reportPack);
    } catch {
      /* ignore */
    }
  }, [reportPack]);

  useEffect(() => {
    try {
      localStorage.setItem(SENSORY_GRAPH_STORAGE_KEY, JSON.stringify(selectedSensoryGraphs));
    } catch {
      /* ignore */
    }
  }, [selectedSensoryGraphs]);

  useEffect(() => {
    const configured = normalizeSensoryGraphSelection(report?.reportVisibleGraphs);
    if (configured.length === 0) return;
    setSelectedSensoryGraphs((prev) => (
      prev.length === configured.length && prev.every((id, idx) => id === configured[idx])
        ? prev
        : configured
    ));
  }, [report?.reportVisibleGraphs]);

  useEffect(() => {
    if (isPreview || !report?.patientProfileId) return;
    let cancelled = false;
    api<ReportHistoryRow[]>(`/reports/history?patientProfileId=${encodeURIComponent(report.patientProfileId)}`)
      .then((h) => {
        if (!cancelled) setHistory(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isPreview, report?.patientProfileId]);

  useEffect(() => {
    if (!id || history.length < 2 || isPreview) return;
    const idx = history.findIndex((h) => h.id === id);
    if (idx <= 0) return;
    const prevId = history[idx - 1].id;
    let cancelled = false;
    setCompareError(false);
    api<ReportCompareResponse>(`/reports/compare?ids=${encodeURIComponent(prevId)},${encodeURIComponent(id)}`)
      .then((c) => {
        if (!cancelled) setCompare(c);
      })
      .catch(() => {
        if (!cancelled) setCompareError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, history, isPreview]);

  const canAddNotes = user?.role === 'THERAPIST' || user?.role === 'ADMIN';

  const suicideEvidenceHash = useMemo(() => {
    const flags = report?.additionalScores?.clinicalFlags as
      | { suicideRisk?: boolean; asqPositive?: boolean }
      | undefined;
    if (!flags?.suicideRisk) return '#questionnaire-responses-explorer';
    const q = flags.asqPositive ? 'filter=std%3Aasq' : 'filter=std%3Aphq9';
    return `#questionnaire-responses-explorer?${q}`;
  }, [report?.additionalScores?.clinicalFlags]);

  const aceEvidenceHash = '#questionnaire-responses-explorer?filter=std%3Aace';
  const moodEvidenceHash = '#questionnaire-responses-explorer?filter=mood';

  const tocEntries = useMemo(() => {
    if (!report) return [] as { id: string; label: string }[];
    const r = report;
    const items: { id: string; label: string }[] = [];
    items.push({ id: 'report-journey', label: t('report.reportJourneyTitle') });
    items.push({ id: 'assessment-battery', label: t('report.assessmentBatteryTitle') });
    if (r.recommendations?.clinicalPriority != null) {
      items.push({ id: 'clinical-priority', label: t('report.clinicalPriority') });
    }
    items.push({ id: 'at-a-glance', label: t('report.atAGlance') });
    if (r.recommendations) {
      items.push({ id: 'executive-summary', label: t('report.executiveSummary') });
      if (
        r.recommendations.clinicalDiscussionParagraphs &&
        r.recommendations.clinicalDiscussionParagraphs.length > 0
      ) {
        items.push({ id: 'clinical-discussion', label: t('report.clinicalDiscussionTitle') });
      }
      if (r.recommendations.reportEducationalNotes && r.recommendations.reportEducationalNotes.length > 0) {
        items.push({ id: 'report-how-to-read', label: t('report.howToReadTitle') });
      }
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
    items.push({ id: 'chapter-sensory', label: t('report.chapterSensoryTitle') });
    items.push({ id: 'profile-summary', label: t('report.profileSummary') });
    if (r.scores.sensoryQuadrants) {
      items.push({ id: 'sensory-quadrant', label: t('report.sensoryQuadrant') });
    }
    items.push({ id: 'charts', label: t('report.charts') });
    items.push({ id: 'category-breakdown', label: t('report.categoryBreakdown') });
    items.push({ id: 'chapter-wellbeing', label: t('report.chapterWellbeingTitle') });
    if (r.sentimentScores) {
      items.push({ id: 'mood-assessment', label: t('report.moodAssessment') });
    }
    if (r.additionalScores?.compositeMentalHealth) {
      items.push({ id: 'composite-mental-health', label: t('report.compositeIndex') });
    }
    if (
      r.additionalScores?.clinicalFlags &&
      (r.additionalScores.clinicalFlags.suicideRisk ||
        r.additionalScores.clinicalFlags.highAce ||
        r.additionalScores.clinicalFlags.combinedAnxietyDepression ||
        r.additionalScores.clinicalFlags.provisionalPtsdScreen)
    ) {
      items.push({ id: 'clinical-flags', label: t('report.clinicalFlags') });
    }
    if (
      r.additionalScores &&
      Object.keys(r.additionalScores).filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).length > 0
    ) {
      items.push({ id: 'detailed-assessments', label: t('report.detailedAssessments') });
    }
    if (r.additionalScores?.sensoryMentalHealthCorrelation) {
      items.push({ id: 'sensory-mental-health', label: t('report.sensoryMentalHealth') });
    }
    items.push({ id: 'chapter-evidence', label: t('report.chapterEvidenceTitle') });
    items.push({ id: 'questionnaire-responses-explorer', label: t('report.responsesTrailTitle') });
    items.push({ id: 'chapter-records', label: t('report.chapterRecordsTitle') });
    if (!isPreview && history.length >= 2) {
      items.push({ id: 'report-trends', label: t('report.trendsTitle') });
      items.push({ id: 'report-compare', label: t('report.compareTitle') });
    }
    items.push({ id: 'ehr-summary', label: t('report.ehrSummaryTitle') });
    items.push({ id: 'chapter-sharing', label: t('report.chapterSharingTitle') });
    if (r.followUpResponses && r.followUpResponses.length > 0) {
      items.push({ id: 'patient-context', label: t('report.patientContext') });
    }
    items.push({ id: 'patient-summary', label: t('report.patientSummary') });
    items.push({ id: 'communication', label: t('report.communicationPageTitle') });
    items.push({ id: 'resources', label: t('report.resources') });
    items.push({ id: 'chapter-reference', label: t('report.chapterReferenceTitle') });
    items.push({ id: 'understanding-scores', label: t('report.understandingScores') });
    items.push({ id: 'report-limitations', label: t('report.limitationsTitle') });
    if (!isPreview && (r.therapistNotes?.length || canAddNotes)) {
      items.push({ id: 'therapist-notes', label: t('report.therapistNotes') });
    }
    items.push({ id: 'report-document-footer', label: t('report.documentFooterTitle') });
    return items;
  }, [report, isPreview, canAddNotes, t, history.length]);

  const tocFiltered = useMemo(() => {
    const q = tocFilter.trim().toLowerCase();
    if (!q) return tocEntries;
    return tocEntries.filter((e) => e.label.toLowerCase().includes(q));
  }, [tocEntries, tocFilter]);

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

  const startHereChips = useMemo(() => {
    if (!report) return [] as Array<{ id: string; label: string; value: string; href: string; tone: 'alert' | 'warn' | 'info' }>;
    const chips: Array<{ id: string; label: string; value: string; href: string; tone: 'alert' | 'warn' | 'info' }> = [];

    const flags = report.additionalScores?.clinicalFlags;
    const flagCount = Number(!!flags?.suicideRisk) + Number(!!flags?.highAce) + Number(!!flags?.combinedAnxietyDepression) + Number(!!flags?.provisionalPtsdScreen);
    if (flagCount > 0) {
      chips.push({
        id: 'flags',
        label: t('report.startHereChipFlags'),
        value: String(flagCount),
        href: '#clinical-flags',
        tone: flags?.suicideRisk ? 'alert' : 'warn',
      });
    }

    if (report.recommendations?.clinicalPriority != null) {
      chips.push({
        id: 'priority',
        label: t('report.startHereChipPriority'),
        value: `${report.recommendations.clinicalPriorityLabel} (${report.recommendations.clinicalPriority}/100)`,
        href: '#clinical-priority',
        tone: report.recommendations.clinicalPriority >= 70 ? 'alert' : report.recommendations.clinicalPriority >= 45 ? 'warn' : 'info',
      });
    }

    if (report.additionalScores?.compositeMentalHealth) {
      const index = report.additionalScores.compositeMentalHealth.index;
      chips.push({
        id: 'composite',
        label: t('report.startHereChipComposite'),
        value: `${index}/100`,
        href: '#composite-mental-health',
        tone: index < 40 ? 'alert' : index < 65 ? 'warn' : 'info',
      });
    }

    if (report.scores.sensoryQuadrants?.dominantQuadrant) {
      chips.push({
        id: 'quadrant',
        label: t('report.startHereChipQuadrant'),
        value: report.scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim(),
        href: '#sensory-quadrant',
        tone: 'info',
      });
    }

    const topCategory = topCategoryPatterns[0];
    if (topCategory) {
      chips.push({
        id: 'top-category',
        label: t('report.startHereChipTopCategory'),
        value: CATEGORY_LABELS[topCategory.cat] || topCategory.cat,
        href: '#category-breakdown',
        tone: 'info',
      });
    }

    return chips.slice(0, 5);
  }, [report, t, topCategoryPatterns]);

  const notMeasuredAssessments = useMemo(() => {
    if (!report?.assessmentsIncluded || report.assessmentsIncluded.length === 0) return [] as string[];
    const inc = new Set(report.assessmentsIncluded);
    return ASSESSMENT_IDS.filter((aid) => !inc.has(aid)).map((aid) => ASSESSMENT_TYPES[aid]?.label ?? aid);
  }, [report?.assessmentsIncluded]);

  const copyClinicalSummary = useCallback(() => {
    if (!report) return;
    const lines: string[] = [];
    lines.push(report.patientName);
    lines.push(new Date(report.createdAt).toLocaleDateString());
    if (report.questionnaireCompletedAt) {
      lines.push(`${t('report.footerCompleted')}: ${new Date(report.questionnaireCompletedAt).toLocaleString()}`);
    }
    if (report.recommendations?.clinicalPriority != null) {
      lines.push(
        `${t('report.clinicalPriority')}: ${report.recommendations.clinicalPriorityLabel} (${report.recommendations.clinicalPriority}/100)`,
      );
    }
    if (report.recommendations?.executiveSummary) {
      lines.push('', `${t('report.executiveSummary')}:`, report.recommendations.executiveSummary);
    }
    if (report.recommendations?.clinicalDiscussionParagraphs?.length) {
      lines.push('', `${t('report.clinicalDiscussionTitle')}:`);
      report.recommendations.clinicalDiscussionParagraphs.forEach((p) => lines.push(p));
    }
    const flags = report.additionalScores?.clinicalFlags;
    if (
      flags &&
      (flags.suicideRisk || flags.highAce || flags.combinedAnxietyDepression || flags.provisionalPtsdScreen)
    ) {
      lines.push('', `${t('report.clinicalFlags')}:`);
      if (flags.suicideRisk) {
        lines.push(
          `- ${(flags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — assess suicide risk`,
        );
      }
      if (flags.highAce) lines.push('- High ACE score — trauma-informed care recommended');
      if (flags.combinedAnxietyDepression) lines.push('- Combined anxiety and depression — comprehensive assessment recommended');
      if (flags.provisionalPtsdScreen) lines.push('- PC-PTSD-5 provisional positive — consider PTSD assessment');
    }
    if (report.recommendations?.prioritizedRecommendations?.length) {
      lines.push('', `${t('report.startHereTitle')}:`);
      report.recommendations.prioritizedRecommendations.forEach((r) => lines.push(`- ${r}`));
    }
    if (report.recommendations?.concerns?.length) {
      lines.push('', `${t('report.clinicalConcernsTitle')}:`);
      report.recommendations.concerns.forEach((c) => lines.push(`- ${c}`));
    }
    lines.push('', t('report.footerDisclaimer'));
    navigator.clipboard.writeText(lines.join('\n')).then(
      () => setClinicalCopyStatus(true),
      () => setClinicalCopyStatus(false),
    );
    setTimeout(() => setClinicalCopyStatus(null), 2500);
  }, [report, t]);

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

  useEffect(() => {
    function applyHash() {
      const raw = window.location.hash.slice(1);
      if (!raw) {
        setResponsesUrlFilter(undefined);
        return;
      }
      const [idPart, queryPart] = raw.split('?');
      const params = new URLSearchParams(queryPart || '');
      const f = params.get('filter');
      setResponsesUrlFilter(f ?? undefined);
      const el = document.getElementById(idPart);
      if (el) {
        window.requestAnimationFrame(() => {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [report]);

  useEffect(() => {
    function onScroll() {
      setShowBackToTop(window.scrollY > 400);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (viewMode !== 'report') return;
    const sections = tocEntries
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => !!el && el.offsetParent !== null);
    if (!sections.length) return;
    setActiveTocId((prev) => (prev && sections.some((el) => el.id === prev) ? prev : sections[0].id));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (!visible.length) return;
        setActiveTocId((visible[0].target as HTMLElement).id);
      },
      { rootMargin: '-16% 0px -68% 0px', threshold: [0, 0.2, 1] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [tocEntries, viewMode, clinicalOnly, reportPack]);

  useEffect(() => {
    if (viewMode !== 'report') setShowMobileToc(false);
  }, [viewMode]);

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
        <a href="#report-main" className={styles.skipLink}>
          {t('report.skipToContent')}
        </a>
        <div className={styles.skeletonWrap} aria-busy="true" aria-live="polite">
          <div className={styles.skeletonLine} style={{ width: '55%' }} />
          <div className={styles.skeletonLine} style={{ width: '85%' }} />
          <div className={styles.skeletonLine} style={{ width: '70%' }} />
          <div className={styles.skeletonBlock} />
          <span className={styles.skeletonSrOnly}>{t('report.loadingReport')}</span>
        </div>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className={styles.page}>
        <a href="#report-main" className={styles.skipLink}>
          {t('report.skipToContent')}
        </a>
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

  const radarInsight = useMemo(() => {
    if (radarData.length === 0) return '';
    const topGap = radarData
      .map((row) => ({ category: row.category, gap: Math.abs(row.seeking - row.avoidance) }))
      .sort((a, b) => b.gap - a.gap)[0];
    if (!topGap) return '';
    return t('report.radarInsight', { category: topGap.category, gap: Math.round(topGap.gap) });
  }, [radarData, t]);

  const barInsight = useMemo(() => {
    if (barData.length === 0) return '';
    const topSeeking = [...barData].sort((a, b) => b.Seeking - a.Seeking)[0];
    const topAvoidance = [...barData].sort((a, b) => b.Avoidance - a.Avoidance)[0];
    if (!topSeeking || !topAvoidance) return '';
    return t('report.barInsight', {
      seekingCategory: topSeeking.name,
      seeking: Math.round(topSeeking.Seeking),
      avoidanceCategory: topAvoidance.name,
      avoidance: Math.round(topAvoidance.Avoidance),
    });
  }, [barData, t]);

  const mentalHealthInsight = useMemo(() => {
    if (mentalHealthChartData.length < 2) return '';
    const sorted = [...mentalHealthChartData].sort((a, b) => b.score - a.score);
    const best = sorted[0];
    const worst = sorted[sorted.length - 1];
    return t('report.mentalHealthInsight', {
      best: best.name,
      bestScore: Math.round(best.score),
      worst: worst.name,
      worstScore: Math.round(worst.score),
    });
  }, [mentalHealthChartData, t]);

  const scatterInsight = useMemo(() => {
    if (scatterData.length === 0 || compositeIndex == null) return '';
    const avgBlend = Math.round(scatterData.reduce((sum, row) => sum + row.x, 0) / scatterData.length);
    const tone =
      avgBlend >= 65
        ? t('report.scatterToneHigh')
        : avgBlend >= 45
          ? t('report.scatterToneMid')
          : t('report.scatterToneLow');
    return t('report.scatterInsight', {
      index: Math.round(compositeIndex),
      blend: avgBlend,
      tone,
    });
  }, [scatterData, compositeIndex, t]);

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

  const toggleSensoryGraph = (graphId: SensoryGraphId) => {
    setSelectedSensoryGraphs((prev) => {
      if (prev.includes(graphId)) {
        const next = prev.filter((id) => id !== graphId);
        return next.length > 0 ? next : prev;
      }
      return [...prev, graphId];
    });
  };

  const isGraphEnabled = (graphId: SensoryGraphId) => selectedSensoryGraphs.includes(graphId);
  const iconRanked = [...categories]
    .map((cat) => {
      const c = report.scores.categories[cat];
      return { cat, intensity: (c.seekingNormalized + c.avoidanceNormalized) / 2 };
    })
    .sort((a, b) => b.intensity - a.intensity)
    .slice(0, 3);

  const categorySummaryData = categories.map((cat) => {
    const c = report.scores.categories[cat];
    const spread = Math.abs(c.seekingNormalized - c.avoidanceNormalized);
    return {
      cat,
      name: CATEGORY_LABELS[cat] || cat,
      seeking: c.seekingNormalized,
      avoidance: c.avoidanceNormalized,
      spread,
      balance: Math.round(100 - spread),
      average: Math.round((c.seekingNormalized + c.avoidanceNormalized) / 2),
      interpretation: c.interpretation,
    };
  });

  const triggerParetoData = categories
    .map((cat) => {
      const count = responseEvidence.sensoryByCategory[cat]?.length ?? 0;
      return { name: CATEGORY_LABELS[cat] || cat, count };
    })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((row, i, arr) => {
      const total = arr.reduce((sum, x) => sum + x.count, 0);
      const upto = arr.slice(0, i + 1).reduce((sum, x) => sum + x.count, 0);
      return {
        ...row,
        cumulativePercent: total > 0 ? Math.round((upto / total) * 100) : 0,
      };
    });

  const severityMatrixData = categorySummaryData.map((row) => ({
    x: row.seeking,
    y: row.avoidance,
    z: Math.max(10, row.spread),
    name: row.name,
  }));

  const bodyMapRegions = [
    { key: 'VISUAL', x: 160, y: 60, label: 'Eyes' },
    { key: 'AUDITORY', x: 92, y: 80, label: 'Ears' },
    { key: 'TACTILE', x: 160, y: 148, label: 'Skin' },
    { key: 'OLFACTORY', x: 160, y: 90, label: 'Nose' },
    { key: 'GUSTATORY', x: 160, y: 110, label: 'Taste' },
    { key: 'VESTIBULAR', x: 226, y: 80, label: 'Balance' },
    { key: 'PROPRIOCEPTIVE', x: 160, y: 232, label: 'Body' },
    { key: 'COMBINED_SENSORY_INPUT', x: 160, y: 300, label: 'Combined' },
  ] as const;

  const timestampedSensoryEvents = Object.entries(responseEvidence.sensoryByCategory).flatMap(([cat, rows]) =>
    (rows ?? [])
      .map((row) => row as typeof row & { createdAt?: string; timestamp?: string; answeredAt?: string })
      .map((row) => ({
        cat,
        ts: row.timestamp ?? row.createdAt ?? row.answeredAt ?? null,
      }))
      .filter((e): e is { cat: string; ts: string } => !!e.ts && !Number.isNaN(Date.parse(e.ts)))
  );

  const heatSlots = ['00-06', '06-12', '12-18', '18-24'];
  const sensoryTimeHeatmapData =
    timestampedSensoryEvents.length > 0
      ? categories.map((cat) => {
          const rowsForCat = timestampedSensoryEvents.filter((event) => event.cat === cat);
          const buckets = [0, 0, 0, 0];
          rowsForCat.forEach((event) => {
            const hour = new Date(event.ts).getHours();
            const idx = hour < 6 ? 0 : hour < 12 ? 1 : hour < 18 ? 2 : 3;
            buckets[idx] += 1;
          });
          return {
            category: CATEGORY_LABELS[cat] || cat,
            ...Object.fromEntries(heatSlots.map((slot, idx) => [slot, buckets[idx]])),
          };
        })
      : [];

  const parseNumericCell = (value: string | number) => {
    if (typeof value === 'number') return value;
    const n = Number(String(value).match(/-?\d+(\.\d+)?/)?.[0]);
    return Number.isFinite(n) ? n : null;
  };

  const compareTrendFor = (
    key: string,
    row: { baseline: string | number; current: string | number; change: string },
  ): 'improved' | 'worse' | 'stable' | 'changed' => {
    const baseline = parseNumericCell(row.baseline);
    const current = parseNumericCell(row.current);
    const parsedDelta = parseNumericCell(row.change);
    const delta = baseline != null && current != null ? current - baseline : parsedDelta;
    if (delta == null) return 'changed';
    if (Math.abs(delta) < 0.01) return 'stable';

    const keyLower = key.toLowerCase();
    const lowerIsBetter = /(phq|gad|ace|k10|pss|isi|audit|cesd|phq15|risk|symptom|distress|severity|ptsd)/i.test(keyLower);
    const higherIsBetter = /(who|wellbeing|well-being|cdrisc|resilience|rosenberg|composite|index)/i.test(keyLower);

    if (lowerIsBetter) return delta < 0 ? 'improved' : 'worse';
    if (higherIsBetter) return delta > 0 ? 'improved' : 'worse';
    return 'changed';
  };

  const prePostInterventionData =
    compare?.comparison
      ? categories
          .map((cat) => {
            const label = CATEGORY_LABELS[cat] || cat;
            const entry = Object.entries(compare.comparison).find(([key]) =>
              key.toLowerCase().includes(label.toLowerCase())
            );
            if (!entry) return null;
            const row = entry[1];
            const baseline = parseNumericCell(row.baseline);
            const current = parseNumericCell(row.current);
            if (baseline == null || current == null) return null;
            return { name: label, baseline, current };
          })
          .filter((row): row is { name: string; baseline: number; current: number } => !!row)
      : [];

  const sensoryTrendLineData = !isPreview && history.length >= 2
    ? [...history]
        .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
        .map((row) => {
          const d = row.dominantQuadrant || '';
          return {
            date: new Date(row.createdAt).toLocaleDateString(),
            lowRegistration: /low/i.test(d) ? 1 : 0,
            sensationSeeking: /seeking/i.test(d) ? 1 : 0,
            sensorySensitivity: /sensitivity/i.test(d) ? 1 : 0,
            sensationAvoiding: /avoid/i.test(d) ? 1 : 0,
          };
        })
    : [];

  const ehrSummaryText = useMemo(() => {
    if (!report) return '';
    const lines: string[] = [];
    lines.push(`SUBJECTIVE / DATA: Sensory & screening questionnaire — ${report.patientName}`);
    lines.push(`DATE: ${new Date(report.createdAt).toLocaleDateString()}`);
    if (report.questionnaireCompletedAt) {
      lines.push(`QUESTIONNAIRE COMPLETED: ${new Date(report.questionnaireCompletedAt).toLocaleString()}`);
    }
    if (report.recommendations?.executiveSummary) {
      lines.push(`SUMMARY: ${report.recommendations.executiveSummary}`);
    }
    if (report.recommendations?.prioritizedRecommendations?.length) {
      lines.push(`PRIORITIES: ${report.recommendations.prioritizedRecommendations.slice(0, 5).join(' | ')}`);
    }
    const flags = report.additionalScores?.clinicalFlags;
    if (flags && (flags.suicideRisk || flags.highAce || flags.combinedAnxietyDepression)) {
      const bits: string[] = [];
      if (flags.suicideRisk) bits.push('suicide screen positive');
      if (flags.highAce) bits.push('high ACE');
      if (flags.combinedAnxietyDepression) bits.push('combined anxiety/depression');
      lines.push(`FLAGS: ${bits.join('; ')}`);
    }
    if (report.additionalScores?.phq9) lines.push(`PHQ-9: ${report.additionalScores.phq9.total}/27`);
    if (report.additionalScores?.gad7) lines.push(`GAD-7: ${report.additionalScores.gad7.total}/21`);
    if (report.scores.sensoryQuadrants) {
      lines.push(`SENSORY QUADRANT: ${report.scores.sensoryQuadrants.dominantQuadrant}`);
    }
    lines.push(`ASSESSMENT BATTERY: ${(report.assessmentsIncluded ?? []).join(', ')}`);
    lines.push(`PLAN: [ ] Discuss results; [ ] Safety follow-up if flagged; [ ] Sensory strategies per clinical judgment.`);
    return lines.join('\n');
  }, [report]);

  const patientSummaryText = useMemo(() => {
    if (!report) return '';
    return [
      report.scores.sensoryQuadrants
        ? `Your sensory profile: You tend to ${report.scores.sensoryQuadrants.dominantQuadrant
            .replace(/([A-Z])/g, ' ')
            .toLowerCase()
            .trim()} sensory input.`
        : 'See the full report for details.',
      report.sentimentScores ? `Current mood: ${report.sentimentScores.moodLabel}.` : null,
      report.recommendations?.keyStrengths?.length ? `Strengths: ${report.recommendations.keyStrengths.slice(0, 2).join('. ')}` : null,
      report.recommendations?.sensoryInterventions?.length
        ? `Suggested strategies: ${report.recommendations.sensoryInterventions.slice(0, 3).join(' ')}`
        : null,
    ]
      .filter(Boolean)
      .join('\n\n');
  }, [report]);

  const clinicalBriefSummaryText = useMemo(() => {
    if (!report) return '';
    const lines: string[] = [];
    lines.push(`${report.patientName} — ${new Date(report.createdAt).toLocaleDateString()}`);
    if (report.recommendations?.clinicalPriority != null) {
      lines.push(
        `${t('report.clinicalPriority')}: ${report.recommendations.clinicalPriorityLabel} (${report.recommendations.clinicalPriority}/100)`,
      );
    }
    if (report.additionalScores?.compositeMentalHealth) {
      lines.push(`${t('report.compositeIndex')}: ${report.additionalScores.compositeMentalHealth.index}/100`);
    }
    const flags = report.additionalScores?.clinicalFlags;
    if (flags && (flags.suicideRisk || flags.highAce || flags.combinedAnxietyDepression || flags.provisionalPtsdScreen)) {
      const bits: string[] = [];
      if (flags.suicideRisk) bits.push('suicide risk');
      if (flags.highAce) bits.push('high ACE');
      if (flags.combinedAnxietyDepression) bits.push('combined anxiety/depression');
      if (flags.provisionalPtsdScreen) bits.push('PC-PTSD-5 positive');
      lines.push(`${t('report.clinicalFlags')}: ${bits.join('; ')}`);
    }
    if (report.recommendations?.prioritizedRecommendations?.length) {
      lines.push(`${t('report.nextStepsTitle')}: ${report.recommendations.prioritizedRecommendations.slice(0, 3).join(' | ')}`);
    }
    return lines.join('\n');
  }, [report, t]);

  const copyPresetText = useCallback(() => {
    const text =
      summaryPreset === 'ehr'
        ? ehrSummaryText
        : summaryPreset === 'clinical'
          ? clinicalBriefSummaryText
          : patientSummaryText;
    navigator.clipboard.writeText(text).then(
      () => setSummaryCopyStatus(true),
      () => setSummaryCopyStatus(false),
    );
    setTimeout(() => setSummaryCopyStatus(null), 2000);
  }, [clinicalBriefSummaryText, ehrSummaryText, patientSummaryText, summaryPreset]);

  return (
    <div
      className={`${styles.page} ${clinicalOnly ? styles.pageClinicalOnly : ''}`.trim()}
    >
      <a href="#report-main" className={styles.skipLink}>
        {t('report.skipToContent')}
      </a>
      <div className={styles.header}>
        <div className={styles.headerContent}>
          <div>
            <h1>{t('report.title')}</h1>
            <p className={styles.headerMeta}>
              {report.patientName} • {new Date(report.createdAt).toLocaleDateString()}
              {report.questionnaireCompletedAt ? (
                <>
                  {' '}
                  • {t('report.footerCompleted')}: {new Date(report.questionnaireCompletedAt).toLocaleString()}
                </>
              ) : null}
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

      {viewMode === 'report' && (
        <div className={styles.stickyReportBar} role="toolbar" aria-label={t('report.stickyActionsLabel')}>
          <label className={styles.stickyToggle}>
            <input
              type="checkbox"
              checked={clinicalOnly}
              onChange={(e) => {
                const v = e.target.checked;
                setClinicalOnly(v);
                setReportPack(v ? 'clinical' : 'full');
              }}
              aria-describedby="report-clinical-only-hint"
            />
            <span>{t('report.clinicalOnlyView')}</span>
          </label>
          <span id="report-clinical-only-hint" className={styles.srOnly}>
            {t('report.clinicalOnlyDescription')}
          </span>
          <button type="button" className={styles.stickyBtn} onClick={copyClinicalSummary}>
            {clinicalCopyStatus === true
              ? t('report.copied')
              : clinicalCopyStatus === false
                ? t('report.copyFailed')
                : t('report.copyClinicalSummary')}
          </button>
          <button type="button" className={styles.stickyBtn} onClick={viewPDF} disabled={!!pdfLoading} aria-busy={pdfLoading === 'view'}>
            {pdfLoading === 'view' ? t('report.opening') : t('report.viewPdf')}
          </button>
          <button type="button" className={styles.stickyBtnSecondary} onClick={downloadPDF} disabled={!!pdfLoading} aria-busy={pdfLoading === 'download'}>
            {pdfLoading === 'download' ? t('report.downloading') : t('report.downloadPdf')}
          </button>
          <label className={styles.stickySelectLabel}>
            <span className={styles.srOnly}>{t('report.reportPackLabel')}</span>
            <select
              className={styles.stickySelect}
              value={reportPack}
              onChange={(e) => {
                const v = e.target.value as 'full' | 'clinical' | 'education';
                setReportPack(v);
                if (v === 'clinical') setClinicalOnly(true);
                else setClinicalOnly(false);
              }}
              aria-label={t('report.reportPackLabel')}
            >
              <option value="full">{t('report.reportPackFull')}</option>
              <option value="clinical">{t('report.reportPackClinical')}</option>
              <option value="education">{t('report.reportPackEducation')}</option>
            </select>
          </label>
        </div>
      )}

      {viewMode === 'report' && startHereChips.length > 0 ? (
        <section className={styles.startHereStrip} aria-label={t('report.startHereQuickTitle')}>
          <h2 className={styles.startHereStripTitle}>{t('report.startHereQuickTitle')}</h2>
          <p className={styles.startHereStripIntro}>{t('report.startHereQuickIntro')}</p>
          <div className={styles.startHereStripGrid}>
            {startHereChips.map((chip) => (
              <a key={chip.id} href={chip.href} className={styles.startHereChip} data-tone={chip.tone}>
                <span className={styles.startHereChipLabel}>{chip.label}</span>
                <span className={styles.startHereChipValue}>{chip.value}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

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
      {report.additionalScores?.clinicalFlags &&
        (report.additionalScores.clinicalFlags.suicideRisk ||
          report.additionalScores.clinicalFlags.highAce ||
          report.additionalScores.clinicalFlags.combinedAnxietyDepression ||
          report.additionalScores.clinicalFlags.provisionalPtsdScreen) && (
        <div className={styles.clinicalFlagsBanner} role="alert">
          <strong>⚠ {t('report.clinicalFlagsTitle')}</strong>
          <ul>
            {report.additionalScores.clinicalFlags.suicideRisk && (
              <li>
                {(report.additionalScores.clinicalFlags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — assess suicide risk
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={suicideEvidenceHash} className={styles.bannerEvidenceLink}>
                      {t('report.viewSupportingResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.highAce && (
              <li>
                High ACE score — trauma-informed care recommended
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={aceEvidenceHash} className={styles.bannerEvidenceLink}>
                      {t('report.viewAceResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && (
              <li>
                Combined anxiety and depression
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={moodEvidenceHash} className={styles.bannerEvidenceLink}>
                      {t('report.viewMoodResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.provisionalPtsdScreen && (
              <li>PC-PTSD-5 provisional positive — consider PTSD assessment</li>
            )}
          </ul>
        </div>
      )}

      <div className={styles.reportLayout}>
        <aside className={styles.reportSidebar}>
          <nav className={styles.toc} aria-label={t('report.tocAriaLabel')}>
            <h3 className={styles.tocTitle}>{t('report.contents')}</h3>
            <input
              type="search"
              className={styles.tocSearch}
              placeholder={t('report.tocSearchPlaceholder')}
              value={tocFilter}
              onChange={(e) => setTocFilter(e.target.value)}
              aria-label={t('report.tocSearchPlaceholder')}
            />
            <ul className={styles.tocList}>
              {tocFiltered.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`${styles.tocLink} ${activeTocId === item.id ? styles.tocLinkActive : ''}`.trim()}
                    aria-current={activeTocId === item.id ? 'location' : undefined}
                    onClick={() => setActiveTocId(item.id)}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main id="report-main" className={styles.reportMain} tabIndex={-1}>
      <section
        id="report-journey"
        className={`${styles.reportJourneyCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
      >
        <h2 className={styles.reportJourneyHeading}>{t('report.reportJourneyTitle')}</h2>
        <p className={styles.sectionIntro}>{t('report.reportJourneyIntro')}</p>
        <ol className={styles.reportJourneyList}>
          <li>
            <a href="#at-a-glance">{t('report.reportJourneyStep1Link')}</a>
            {' — '}
            {t('report.reportJourneyStep1Body')}
          </li>
          <li>
            <a href="#executive-summary">{t('report.reportJourneyStep2Link')}</a>
            {' — '}
            {t('report.reportJourneyStep2Body')}
          </li>
          <li>
            <a href="#chapter-sensory">{t('report.reportJourneyStep3Link')}</a>
            {' — '}
            {t('report.reportJourneyStep3Body')}
          </li>
          <li>
            <a href="#chapter-wellbeing">{t('report.reportJourneyStep4Link')}</a>
            {' — '}
            {t('report.reportJourneyStep4Body')}
          </li>
          <li>
            <a href="#questionnaire-responses-explorer">{t('report.reportJourneyStep5Link')}</a>
            {' — '}
            {t('report.reportJourneyStep5Body')}
          </li>
          <li>
            <a href="#chapter-records">{t('report.reportJourneyStep6Link')}</a>
            {' — '}
            {t('report.reportJourneyStep6Body')}
          </li>
        </ol>
        <p className={styles.reportJourneyFootnote}>{t('report.reportJourneyFootnote')}</p>
      </section>

      <section id="assessment-battery" className={styles.reportBatteryCard}>
        <h2 className={styles.reportBatteryHeading}>{t('report.assessmentBatteryTitle')}</h2>
        <p className={styles.sectionIntro}>{t('report.assessmentBatteryIntro')}</p>
        {assessmentBatteryLine ? (
          <p className={styles.reportBatterySummary}>
            <strong>{t('report.footerBattery')}:</strong> {assessmentBatteryLine}
          </p>
        ) : null}
        <ul className={styles.batteryLinkList}>
          <li>
            <a href="#profile-summary">{t('report.batterySensoryTitle')}</a>
            <span className={styles.batteryLinkHint}> — {t('report.batterySensoryHint')}</span>
          </li>
          {report.sentimentScores ? (
            <li>
              <a href="#mood-assessment">{t('report.batteryMoodTitle')}</a>
              <span className={styles.batteryLinkHint}> — {t('report.batteryMoodHint')}</span>
            </li>
          ) : null}
          {(report.assessmentsIncluded ?? []).map((aid) => {
            const label = (ASSESSMENT_TYPES as Record<string, { label: string }>)[aid]?.label ?? aid;
            const hasDetail = ASSESSMENT_DISPLAY[aid] != null;
            return (
              <li key={aid}>
                {hasDetail ? (
                  <a href={`#std-assess-${aid}`}>{label}</a>
                ) : (
                  <span>{label}</span>
                )}
                <span className={styles.batteryLinkHint}>
                  {' — '}
                  {hasDetail ? t('report.batteryStandardHint') : t('report.batteryNoDetailHint')}
                </span>
              </li>
            );
          })}
        </ul>
        {evidenceHasRows ? (
          <p className={styles.evidenceHint}>
            <a href="#questionnaire-responses-explorer">{t('report.batteryEvidenceCta')}</a>
          </p>
        ) : null}
      </section>

      {report.recommendations?.clinicalPriority != null && (
        <section id="clinical-priority" className={styles.priorityCard}>
          <h2>{t('report.clinicalPriority')}</h2>
          <div className={styles.priorityBadge} data-level={report.recommendations.clinicalPriorityLabel?.toLowerCase()}>
            {report.recommendations.clinicalPriorityLabel} ({report.recommendations.clinicalPriority}/100)
          </div>
        </section>
      )}

      <section id="at-a-glance" className={`${styles.atGlanceCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
        <h2>{t('report.atAGlance')}</h2>
        <p className={styles.atGlanceIntro}>{t('report.atGlanceIntro')}</p>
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
          {report.additionalScores?.clinicalFlags &&
            (report.additionalScores.clinicalFlags.suicideRisk ||
              report.additionalScores.clinicalFlags.highAce ||
              report.additionalScores.clinicalFlags.provisionalPtsdScreen) && (
            <div className={styles.atGlanceItem}>
              <span className={styles.atGlanceLabel}>{t('report.atGlanceClinicalFlags')}</span>
              <span className={styles.atGlanceValue}>{t('report.atGlanceSeeBelow')}</span>
            </div>
          )}
        </div>
      </section>

      {report.recommendations && (
        <section id="executive-summary" className={styles.recommendationsCard}>
          <h2>{t('report.executiveSummary')}</h2>
          <p className={styles.executiveSummary}>{report.recommendations.executiveSummary}</p>

          {(report.recommendations.clinicalDiscussionParagraphs?.length ?? 0) > 0 && (
            <div id="clinical-discussion" className={styles.clinicalDiscussionBlock}>
              <h3>{t('report.clinicalDiscussionTitle')}</h3>
              <p className={styles.clinicalDiscussionIntro}>{t('report.clinicalDiscussionIntro')}</p>
              <div className={styles.clinicalProse}>
                {report.recommendations.clinicalDiscussionParagraphs!.map((p, i) => (
                  <p key={i} className={styles.clinicalProseParagraph}>
                    {p}
                  </p>
                ))}
              </div>
              {(report.recommendations.academicReferenceList?.length ?? 0) > 0 && (
                <div className={styles.academicReferences}>
                  <h4 className={styles.academicReferencesHeading}>{t('report.academicReferencesTitle')}</h4>
                  <ol className={styles.academicReferencesList}>
                    {report.recommendations.academicReferenceList!.map((r) => (
                      <li key={r.id}>{r.citation}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {report.recommendations.reportEducationalNotes && report.recommendations.reportEducationalNotes.length > 0 ? (
            <div
              id="report-how-to-read"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
              <h3>{t('report.howToReadTitle')}</h3>
              <p className={styles.howToReadIntro}>{t('report.howToReadIntro')}</p>
              <ul className={styles.howToReadList}>
                {report.recommendations.reportEducationalNotes.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ) : null}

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
            <div className={clinicalOnly ? styles.clinicalHidden : undefined}>
              <div className={styles.recommendationBlock}>
                <h3>{t('report.keyStrengthsTitle')}</h3>
                <ul className={styles.strengthsList}>
                  {report.recommendations.keyStrengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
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
            <div className={clinicalOnly ? styles.clinicalHidden : undefined}>
              <div className={styles.recommendationBlock}>
                <h3>{t('report.treatmentSuggestionsTitle')}</h3>
                <ul className={styles.recommendationList}>
                {report.recommendations.treatmentSuggestions.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
                </ul>
              </div>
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
            <div className={clinicalOnly ? styles.clinicalHidden : undefined}>
              <div className={styles.recommendationBlock}>
                <h3>{t('report.sensoryInterventionsTitle')}</h3>
                <ul className={styles.recommendationList}>
                  {report.recommendations.sensoryInterventions.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {(report.recommendations.sensoryDomainAnalysis?.length ?? 0) > 0 && (
            <div
              id="detailed-sensory-domains"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
              <h3>{t('report.detailedSensoryDomainsTitle')}</h3>
              <div className={styles.clinicalProse}>
                {report.recommendations.sensoryDomainAnalysis!.map((s, i) => (
                  <p key={i} className={styles.clinicalProseParagraph}>
                    {s}
                  </p>
                ))}
              </div>
            </div>
          )}

          {(report.recommendations.mentalHealthNarrative?.length ?? 0) > 0 && (
            <div
              id="detailed-mental-health-narrative"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
              <h3>{t('report.detailedMentalHealthNarrativeTitle')}</h3>
              <div className={styles.clinicalProse}>
                {report.recommendations.mentalHealthNarrative!.map((s, i) => (
                  <p key={i} className={styles.clinicalProseParagraph}>
                    {s}
                  </p>
                ))}
              </div>
            </div>
          )}

          {(report.recommendations.clinicalSynthesis?.length ?? 0) > 0 && (
            <div
              id="clinical-synthesis-detail"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
              <h3>{t('report.clinicalSynthesisTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.clinicalSynthesis!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.functionalImplications?.length ?? 0) > 0 && (
            <div
              id="functional-implications"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
              <h3>{t('report.functionalImplicationsTitle')}</h3>
              <ul className={styles.recommendationList}>
                {report.recommendations.functionalImplications!.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {(report.recommendations.monitoringAndFollowUp?.length ?? 0) > 0 && (
            <div
              id="monitoring-follow-up"
              className={`${styles.recommendationBlock} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
            >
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
        <section
          id="integration-enrichment"
          className={`${styles.recommendationsCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        >
          <h2>{t('report.integrationEnrichmentTitle')}</h2>
          <p className={styles.graphIntro}>{t('report.integrationEnrichmentIntro')}</p>
          <p className={styles.graphIntro}>{t('report.integrationDsmNote')}</p>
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
                <>
                  <h4 className={styles.integrationSubheading}>{t('report.integrationLlmPatientHeading')}</h4>
                  <ul className={styles.recommendationList}>
                    {report.integrationInsights.llm.patientEducation.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </>
              )}
              {(report.integrationInsights.llm.howMeasuresConnect?.length ?? 0) > 0 && (
                <>
                  <h4 className={styles.integrationSubheading}>{t('report.integrationLlmClinicianHeading')}</h4>
                  <ul className={styles.integrationClinicianList}>
                    {report.integrationInsights.llm.howMeasuresConnect!.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </>
              )}
              {(report.integrationInsights.llm.followUpDiscussionPrompts?.length ?? 0) > 0 && (
                <>
                  <h4 className={styles.integrationSubheading}>{t('report.integrationLlmDiscussionHeading')}</h4>
                  <ul className={styles.integrationDiscussionList}>
                    {report.integrationInsights.llm.followUpDiscussionPrompts!.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </>
              )}
              {(report.integrationInsights.llm.literatureInformedParagraphs?.length ?? 0) > 0 && (
                <div className={styles.literatureInformedBlock}>
                  <h4 className={styles.integrationSubheading}>{t('report.integrationLlmLiteratureHeading')}</h4>
                  <p className={styles.graphIntro}>{t('report.integrationLlmLiteratureIntro')}</p>
                  <div className={styles.clinicalProse}>
                    {report.integrationInsights.llm.literatureInformedParagraphs!.map((p, i) => (
                      <p key={i} className={styles.clinicalProseParagraph}>
                        {p}
                      </p>
                    ))}
                  </div>
                  {(report.recommendations?.academicReferenceList?.length ?? 0) > 0 && (
                    <div className={styles.academicReferences}>
                      <h5 className={styles.academicReferencesHeading}>{t('report.academicReferencesTitle')}</h5>
                      <ol className={styles.academicReferencesList}>
                        {report.recommendations!.academicReferenceList!.map((r) => (
                          <li key={`llm-ref-${r.id}`}>{r.citation}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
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

      <div id="chapter-sensory" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterSensoryTitle')}</p>
        <p className={styles.chapterBridgeText}>{t('report.chapterSensoryBridge')}</p>
      <section id="profile-summary" className={`${styles.summaryCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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
                      meta: sensoryScoringTypeLabel(e.scoringType, t),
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

      {report.scores.sensoryQuadrants && isGraphEnabled('quadrantHeatmap') && (
        <section id="sensory-quadrant" className={`${styles.sentimentCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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

      <CollapsibleSection
        id="charts"
        title={t('report.charts')}
        intro={t('report.chartsIntro')}
        defaultExpanded={false}
        sectionClassName={styles.chartsCollapsible}
        contentClassName={styles.chartsCollapsibleContent}
        persistNamespace="report"
      >
        <section className={styles.graphSettingsPanel} aria-label={t('report.sensoryGraphSettingsTitle')}>
          <div>
            <h3 className={styles.graphSettingsTitle}>{t('report.sensoryGraphSettingsTitle')}</h3>
            <p className={styles.graphSettingsIntro}>{t('report.sensoryGraphSettingsIntro')}</p>
          </div>
          <div className={styles.graphSettingsGrid}>
            {SENSORY_GRAPH_OPTIONS.map((option) => (
              <label key={option.id} className={styles.graphSettingItem}>
                <input
                  type="checkbox"
                  checked={selectedSensoryGraphs.includes(option.id)}
                  onChange={() => toggleSensoryGraph(option.id)}
                />
                <span>
                  <strong>{t(option.titleKey)}</strong>
                  <small>{t(option.descriptionKey)}</small>
                </span>
              </label>
            ))}
          </div>
        </section>
        <div className={styles.chartLegend} aria-label={t('report.chartLegendAria')}>
          <span className={styles.chartLegendItem}>
            <span className={styles.legendSwatch} style={{ background: '#0d9488' }} aria-hidden />
            {t('report.chartLegendSeeking')}
          </span>
          <span className={styles.chartLegendItem}>
            <span className={styles.legendSwatch} style={{ background: '#b91c1c' }} aria-hidden />
            {t('report.chartLegendAvoidance')}
          </span>
        </div>
        <div className={styles.chartsGrid}>
          {isGraphEnabled('radarProfile') ? (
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
            {radarInsight ? <p className={styles.chartInsight}>{radarInsight}</p> : null}
          </section>
          ) : null}

          {isGraphEnabled('seekingAvoidanceBars') ? (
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
            {barInsight ? <p className={styles.chartInsight}>{barInsight}</p> : null}
          </section>
          ) : null}

          {isGraphEnabled('stackedCategoryDistribution') ? (
            <section className={styles.section} aria-labelledby="stacked-category-title">
              <h3 className={styles.chartBlockTitle} id="stacked-category-title">
                {t('report.stackedCategoryTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.stackedCategoryIntro')}</p>
              <div className={styles.chart}>
                {categorySummaryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={categorySummaryData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={70} />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="seeking" stackId="profile" fill="#0d9488" name={t('report.chartLegendSeeking')} />
                      <Bar dataKey="avoidance" stackId="profile" fill="#b91c1c" name={t('report.chartLegendAvoidance')} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className={styles.chartEmpty}>No sensory category data available for this chart.</p>
                )}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('mentalHealthComparison') && mentalHealthChartData.length > 0 ? (
            <section className={styles.section} aria-labelledby="mental-health-chart-title">
              <h3 className={styles.chartBlockTitle} id="mental-health-chart-title">
                {t('report.mentalHealthChartTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.mentalHealthChartIntro')}</p>
              <div className={styles.chart} role="img" aria-label={t('report.mentalHealthChartAria')}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={mentalHealthChartData} layout="vertical" margin={{ left: 90 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis type="category" dataKey="name" width={80} />
                    <Tooltip formatter={(v: number) => [`${v}%`, t('report.chartTooltipScore')]} />
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                      {mentalHealthChartData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <button
                type="button"
                className={styles.chartTableToggle}
                onClick={() => setShowMentalHealthTable((v) => !v)}
                aria-expanded={showMentalHealthTable}
              >
                {showMentalHealthTable ? t('report.hideDataTable') : t('report.showDataTable')}
              </button>
              {showMentalHealthTable ? (
                <table className={styles.chartDataTable}>
                  <caption className={styles.chartTableCaption}>{t('report.mentalHealthChartTableCaption')}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t('report.chartTableAssessment')}</th>
                      <th scope="col">{t('report.chartTableNormalized')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mentalHealthChartData.map((row) => (
                      <tr key={row.name}>
                        <td>{row.name}</td>
                        <td>{row.score}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
              {mentalHealthInsight ? <p className={styles.chartInsight}>{mentalHealthInsight}</p> : null}
              <p className={styles.chartFootnote}>{t('report.mentalHealthChartNote')}</p>
            </section>
          ) : null}

          {isGraphEnabled('interpretationDistribution') && pieData.length > 0 ? (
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

          {isGraphEnabled('sensoryMentalHealthScatter') && scatterData.length > 0 ? (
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
              {scatterInsight ? <p className={styles.chartInsight}>{scatterInsight}</p> : null}
            </section>
          ) : null}

          {isGraphEnabled('severityMatrixBubble') ? (
            <section className={styles.section} aria-labelledby="severity-matrix-title">
              <h3 className={styles.chartBlockTitle} id="severity-matrix-title">
                {t('report.severityMatrixTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.severityMatrixIntro')}</p>
              <div className={styles.chart}>
                {severityMatrixData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <ScatterChart margin={{ top: 8, right: 16, bottom: 36, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" dataKey="x" domain={[0, 100]} name="Seeking" />
                      <YAxis type="number" dataKey="y" domain={[0, 100]} name="Avoidance" />
                      <ZAxis type="number" dataKey="z" range={[60, 380]} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                      <Scatter data={severityMatrixData} fill="#0ea5e9" />
                    </ScatterChart>
                  </ResponsiveContainer>
                ) : (
                  <p className={styles.chartEmpty}>No sensory category data available for this chart.</p>
                )}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('triggerPareto') ? (
            <section className={styles.section} aria-labelledby="trigger-pareto-title">
              <h3 className={styles.chartBlockTitle} id="trigger-pareto-title">
                {t('report.triggerParetoTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.triggerParetoIntro')}</p>
              <div className={styles.chart}>
                {triggerParetoData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <ComposedChart data={triggerParetoData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={70} />
                      <YAxis yAxisId="left" allowDecimals={false} />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Bar yAxisId="left" dataKey="count" fill="#0d9488" name={t('report.triggerCountLabel')} />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="cumulativePercent"
                        stroke="#2563eb"
                        strokeWidth={2}
                        name={t('report.cumulativePercentLabel')}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <p className={styles.chartEmpty}>{t('report.triggerParetoEmpty')}</p>
                )}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('profileCards') ? (
            <section className={styles.section} aria-labelledby="profile-cards-title">
              <h3 className={styles.chartBlockTitle} id="profile-cards-title">
                {t('report.profileCardsTitle')}
              </h3>
              <div className={styles.profileCardsGrid}>
                {categorySummaryData.map((row) => (
                  <article key={row.cat} className={styles.profileCard}>
                    <h4>{row.name}</h4>
                    <p>{row.interpretation}</p>
                    <div className={styles.profileCardMeta}>
                      <span>{t('report.chartLegendSeeking')}: {row.seeking}%</span>
                      <span>{t('report.chartLegendAvoidance')}: {row.avoidance}%</span>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('iconSummaryStrip') ? (
            <section className={styles.section} aria-labelledby="summary-strip-title">
              <h3 className={styles.chartBlockTitle} id="summary-strip-title">
                {t('report.summaryStripTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.summaryStripIntro')}</p>
              <div className={styles.summaryStrip}>
                {iconRanked.map((row) => (
                  <div key={row.cat} className={styles.summaryStripItem}>
                    <span aria-hidden className={styles.summaryStripIcon}>◉</span>
                    <span>{CATEGORY_LABELS[row.cat] || row.cat}</span>
                    <strong>{Math.round(row.intensity)}%</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('bodyMap') ? (
            <section className={styles.section} aria-labelledby="body-map-title">
              <h3 className={styles.chartBlockTitle} id="body-map-title">
                {t('report.bodyMapTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.bodyMapIntro')}</p>
              <div className={styles.bodyMapWrap}>
                <svg viewBox="0 0 320 360" className={styles.bodyMapSvg} role="img" aria-label={t('report.bodyMapTitle')}>
                  <circle cx="160" cy="42" r="24" fill="#d1d5db" />
                  <rect x="136" y="68" width="48" height="120" rx="24" fill="#d1d5db" />
                  <rect x="104" y="88" width="24" height="94" rx="12" fill="#d1d5db" />
                  <rect x="192" y="88" width="24" height="94" rx="12" fill="#d1d5db" />
                  <rect x="140" y="186" width="16" height="124" rx="8" fill="#d1d5db" />
                  <rect x="164" y="186" width="16" height="124" rx="8" fill="#d1d5db" />
                  {bodyMapRegions.map((region) => {
                    const raw = report.scores.categories[region.key]?.seekingNormalized ?? 0;
                    const alpha = Math.min(0.8, Math.max(0.15, raw / 120));
                    return (
                      <g key={region.key}>
                        <circle cx={region.x} cy={region.y} r="16" fill={`rgba(13,148,136,${alpha})`} />
                        <text x={region.x} y={region.y + 4} textAnchor="middle" fontSize="8" fill="#0f172a">
                          {Math.round(raw)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>
          ) : null}

          {isGraphEnabled('timeSensoryHeatmap') ? (
            <section className={styles.section} aria-labelledby="time-heatmap-title">
              <h3 className={styles.chartBlockTitle} id="time-heatmap-title">
                {t('report.timeHeatmapTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.timeHeatmapIntro')}</p>
              {sensoryTimeHeatmapData.length > 0 ? (
                <div className={styles.heatmapTableWrap}>
                  <table className={styles.chartDataTable}>
                    <thead>
                      <tr>
                        <th scope="col">{t('report.chartTableAssessment')}</th>
                        {heatSlots.map((slot) => (
                          <th key={slot} scope="col">{slot}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sensoryTimeHeatmapData.map((row) => (
                        <tr key={row.category}>
                          <td>{row.category}</td>
                          {heatSlots.map((slot) => (
                            <td key={slot}>{String(row[slot as keyof typeof row])}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={styles.chartEmpty}>{t('report.timeHeatmapEmpty')}</p>
              )}
            </section>
          ) : null}

          {isGraphEnabled('prePostIntervention') ? (
            <section className={styles.section} aria-labelledby="pre-post-title">
              <h3 className={styles.chartBlockTitle} id="pre-post-title">
                {t('report.prePostTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.prePostIntro')}</p>
              <div className={styles.chart}>
                {prePostInterventionData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={prePostInterventionData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" interval={0} angle={-20} textAnchor="end" height={70} />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="baseline" fill="#94a3b8" name={t('report.compareBaseline')} />
                      <Bar dataKey="current" fill="#0d9488" name={t('report.compareCurrent')} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className={styles.chartEmpty}>{t('report.prePostEmpty')}</p>
                )}
              </div>
            </section>
          ) : null}

          {isGraphEnabled('sensoryTrendLines') ? (
            <section className={styles.section} aria-labelledby="trend-lines-title">
              <h3 className={styles.chartBlockTitle} id="trend-lines-title">
                {t('report.sensoryTrendLinesTitle')}
              </h3>
              <p className={styles.sectionIntro}>{t('report.sensoryTrendLinesIntro')}</p>
              <div className={styles.chart}>
                {sensoryTrendLineData.length > 1 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={sensoryTrendLineData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 1]} ticks={[0, 1]} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="lowRegistration" stroke="#0ea5e9" />
                      <Line type="monotone" dataKey="sensationSeeking" stroke="#14b8a6" />
                      <Line type="monotone" dataKey="sensorySensitivity" stroke="#f59e0b" />
                      <Line type="monotone" dataKey="sensationAvoiding" stroke="#dc2626" />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className={styles.chartEmpty}>{t('report.sensoryTrendLinesEmpty')}</p>
                )}
              </div>
            </section>
          ) : null}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        id="category-breakdown"
        title={t('report.categoryBreakdown')}
        intro={t('report.categoryBreakdownIntro')}
        sectionClassName={`${styles.section} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        persistNamespace="report"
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
                    meta: sensoryScoringTypeLabel(e.scoringType, t),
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
                  {cat === 'COMBINED_SENSORY_INPUT' && 'Clinical note: Combined sensory load can amplify overwhelm when multiple inputs happen together. Reduce concurrent demands, sequence inputs, and add recovery breaks.'}
                </p>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>
      </div>

      <div id="chapter-wellbeing" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterWellbeingTitle')}</p>
        <p className={styles.chapterBridgeText}>{t('report.chapterWellbeingBridge')}</p>

      {report.sentimentScores && (
        <section id="mood-assessment" className={`${styles.sentimentCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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
        <section id="composite-mental-health" className={`${styles.compositeCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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

      {report.additionalScores?.clinicalFlags &&
        (report.additionalScores.clinicalFlags.suicideRisk ||
          report.additionalScores.clinicalFlags.highAce ||
          report.additionalScores.clinicalFlags.combinedAnxietyDepression ||
          report.additionalScores.clinicalFlags.provisionalPtsdScreen) && (
        <section id="clinical-flags" className={styles.flagsCard}>
          <h2>{t('report.clinicalFlagsDashboardTitle')}</h2>
          <div className={styles.flagsDashboard}>
            {report.additionalScores.clinicalFlags.suicideRisk && (
              <div className={styles.flagItem} data-status="critical">
                <span className={styles.flagDot} /> Suicide risk
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={suicideEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewSupportingResponses')}
                    </a>
                  </>
                ) : null}
              </div>
            )}
            {report.additionalScores.clinicalFlags.highAce && (
              <div className={styles.flagItem} data-status="high">
                <span className={styles.flagDot} /> High ACE
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={aceEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewAceResponses')}
                    </a>
                  </>
                ) : null}
              </div>
            )}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && (
              <div className={styles.flagItem} data-status="moderate">
                <span className={styles.flagDot} /> Combined anxiety/depression
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={moodEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewMoodResponses')}
                    </a>
                  </>
                ) : null}
              </div>
            )}
            {report.additionalScores.clinicalFlags.provisionalPtsdScreen && (
              <div className={styles.flagItem} data-status="high">
                <span className={styles.flagDot} /> PC-PTSD-5 screen
              </div>
            )}
          </div>
          <ul className={styles.flagsList}>
            {report.additionalScores.clinicalFlags.suicideRisk && (
              <li>
                {(report.additionalScores.clinicalFlags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — assess suicide risk
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={suicideEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewSupportingResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.highAce && (
              <li>
                High ACE score — trauma-informed care may be beneficial
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={aceEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewAceResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.combinedAnxietyDepression && (
              <li>
                Combined anxiety and depression — comprehensive assessment recommended
                {evidenceHasRows ? (
                  <>
                    {' '}
                    <a href={moodEvidenceHash} className={styles.flagEvidenceLink}>
                      {t('report.viewMoodResponses')}
                    </a>
                  </>
                ) : null}
              </li>
            )}
            {report.additionalScores.clinicalFlags.provisionalPtsdScreen && (
              <li>PC-PTSD-5 provisional positive — consider structured PTSD evaluation</li>
            )}
          </ul>
        </section>
      )}

      {report.additionalScores && Object.keys(report.additionalScores).filter((k) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).length > 0 && (
        <CollapsibleSection
          id="detailed-assessments"
          title={t('report.detailedAssessments')}
          intro={t('report.detailedAssessmentsIntro')}
          sectionClassName={styles.detailedAssessmentsCard}
          persistNamespace="report"
        >
          {Object.entries(report.additionalScores).filter(([k]) => !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k)).map(([key, score]) => {
            const display = ASSESSMENT_DISPLAY[key];
            if (!display || !score || typeof score !== 'object') return null;
            const s = score as Record<string, unknown>;
            return (
              <div key={key} id={`std-assess-${key}`} className={styles.detailedAssessmentBlock}>
                <h3>{display.label}</h3>
                <p className={styles.assessmentScore}>{display.format(score)}</p>
                <p className={styles.assessmentInterpretation}>{String(s.interpretationText || s.interpretation || '')}</p>
                {key === 'phq9' && (
                  <p className={styles.assessmentCutoffs}>Cutoffs: 0–4 minimal, 5–9 mild, 10–14 moderate, 15–19 moderately severe, 20–27 severe. Item 9 screens suicidal ideation.</p>
                )}
                {key === 'gad7' && (
                  <p className={styles.assessmentCutoffs}>Cutoffs: 0–4 minimal, 5–9 mild, 10–14 moderate, 15–21 severe.</p>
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
                {key === 'cesd20' && (
                  <p className={styles.assessmentCutoffs}>0–60 total; ≥16 is a common screening cutoff for clinically significant symptoms.</p>
                )}
                {key === 'tipi' && (
                  <p className={styles.assessmentCutoffs}>Each trait is scored 1–7 from two items. For description only; not diagnostic.</p>
                )}
                {key === 'pcptsd5' && (
                  <p className={styles.assessmentCutoffs}>
                    Provisional positive when trauma is endorsed and the sum of the five symptom items is ≥4. Screening only.
                  </p>
                )}
                {key === 'audit10' && (
                  <p className={styles.assessmentCutoffs}>WHO zones: 0–7 lower risk; 8–15 hazardous; 16–19 harmful; 20+ possible dependence.</p>
                )}
                {key === 'minipip20' && (
                  <p className={styles.assessmentCutoffs}>Five trait means (1–5) from four items each, after reverse-scoring. For description; cite Donnellan et al. (2006).</p>
                )}
                {key === 'phq15' && (
                  <p className={styles.assessmentCutoffs}>0–30 total; ≥10 moderate and ≥15 high somatic severity are common cutoffs in primary care.</p>
                )}
                {key === 'pss10' && (
                  <p className={styles.assessmentCutoffs}>0–40 total (reverse-scored items). Approximate bands: 0–13 lower, 14–26 moderate, 27+ higher perceived stress.</p>
                )}
                {Array.isArray(s.clinicalFlags) && (s.clinicalFlags as string[]).length > 0 && (
                  <ul className={styles.clinicalFlagsInline}>
                    {(s.clinicalFlags as string[]).map((f, i) => <li key={i}>{String(f)}</li>)}
                  </ul>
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

      {report.additionalScores?.sensoryMentalHealthCorrelation && (
        <section id="sensory-mental-health" className={`${styles.sentimentCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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
      </div>

      <div id="chapter-evidence" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterEvidenceTitle')}</p>
        <p className={styles.chapterBridgeText}>{t('report.chapterEvidenceBridge')}</p>
        <section
          id="questionnaire-responses-explorer"
          className={evidenceHasRows ? styles.reportCard : `${styles.reportCardMuted} ${styles.reportCard}`.trim()}
        >
          {evidenceHasRows ? (
            <QuestionnaireResponsesExplorer evidence={responseEvidence} initialFilter={responsesUrlFilter} />
          ) : (
            <p className={styles.sectionIntro}>{t('report.chapterEvidenceEmpty')}</p>
          )}
        </section>
      </div>

      <div id="chapter-records" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterRecordsTitle')}</p>
        <p className={styles.chapterBridgeText}>{t('report.chapterRecordsBridge')}</p>
        {!isPreview && history.length >= 2 ? (
          <section id="report-trends" className={styles.trendsCard}>
            <h2>{t('report.trendsTitle')}</h2>
            <p className={styles.sectionIntro}>{t('report.trendsIntro')}</p>
            <div className={styles.trendRows}>
              <TrendRow label={t('report.trendsPhq9')} history={history} accessor={(h) => h.phq9Total} />
              <TrendRow label={t('report.trendsGad7')} history={history} accessor={(h) => h.gad7Total} />
              <TrendRow label={t('report.trendsWho5')} history={history} accessor={(h) => h.who5Index} />
              <TrendRow
                label={t('report.trendsComposite')}
                history={history}
                accessor={(h) => h.compositeMentalHealthIndex}
              />
            </div>
          </section>
        ) : !isPreview ? (
          <section id="report-trends" className={styles.trendsCard}>
            <h2>{t('report.trendsTitle')}</h2>
            <p className={styles.sectionIntro}>{t('report.trendsNeedHistory')}</p>
          </section>
        ) : null}

        {!isPreview && compare && !compareError ? (
          <section id="report-compare" className={styles.compareCard}>
            <h2>{t('report.compareTitle')}</h2>
            <p className={styles.sectionIntro}>{t('report.compareIntro')}</p>
            <p className={styles.compareMeta}>
              {t('report.compareBaseline')}: {new Date(compare.baseline.createdAt).toLocaleDateString()} →{' '}
              {t('report.compareCurrent')}: {new Date(compare.current.createdAt).toLocaleDateString()}
            </p>
            <ul className={styles.compareList}>
              {Object.entries(compare.comparison).map(([key, row]) => {
                const trend = compareTrendFor(key, row);
                return (
                  <li key={key} className={styles.compareListItem}>
                    <span>
                      <strong>{key}</strong>: {String(row.baseline)} → {String(row.current)} ({row.change})
                    </span>
                    <span className={styles.compareTrendBadge} data-trend={trend}>
                      {t(
                        trend === 'improved'
                          ? 'report.compareTrendImproved'
                          : trend === 'worse'
                            ? 'report.compareTrendWorse'
                            : trend === 'stable'
                              ? 'report.compareTrendStable'
                              : 'report.compareTrendChanged',
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
        {!isPreview && compareError ? (
          <section className={styles.compareCard}>
            <p className={styles.error} role="alert">
              {t('report.compareLoadError')}
            </p>
          </section>
        ) : null}

        <section id="ehr-summary" className={styles.ehrCard}>
          <div className={styles.ehrHeader}>
            <h2>{t('report.ehrSummaryTitle')}</h2>
            <button
              type="button"
              className={styles.stickyBtnSecondary}
              onClick={() => {
                navigator.clipboard.writeText(ehrSummaryText).then(
                  () => setEhrCopyOk(true),
                  () => setEhrCopyOk(false),
                );
                setTimeout(() => setEhrCopyOk(null), 2000);
              }}
            >
              {ehrCopyOk === true ? t('report.copied') : ehrCopyOk === false ? t('report.copyFailed') : t('report.copyEhrSummary')}
            </button>
          </div>
          <p className={styles.sectionIntro}>{t('report.ehrSummaryIntro')}</p>
          <pre className={styles.ehrPre}>{ehrSummaryText}</pre>
        </section>
      </div>

      <div id="chapter-sharing" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterSharingTitle')}</p>
        <p className={styles.chapterBridgeText}>{t('report.chapterSharingBridge')}</p>
        {report.followUpResponses && report.followUpResponses.length > 0 && (
          <section id="patient-context" className={`${styles.section} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}>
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
        id="patient-summary"
        title={t('report.patientFriendlyTitle')}
        intro={t('report.patientFriendlyIntro')}
        defaultExpanded
        sectionClassName={`${styles.patientSummaryCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        persistNamespace="report"
      >
        <div className={styles.patientSummaryHeader}>
          <select
            className={styles.summaryPresetSelect}
            value={summaryPreset}
            onChange={(e) => setSummaryPreset(e.target.value as 'patient' | 'clinical' | 'ehr')}
            aria-label={t('report.summaryPresetLabel')}
          >
            <option value="patient">{t('report.summaryPresetPatient')}</option>
            <option value="clinical">{t('report.summaryPresetClinical')}</option>
            <option value="ehr">{t('report.summaryPresetEhr')}</option>
          </select>
          <button
            type="button"
            className={styles.copyBtn}
            onClick={copyPresetText}
          >
            {summaryCopyStatus === true ? t('report.copied') : summaryCopyStatus === false ? t('report.copyFailed') : t('report.copySummary')}
          </button>
        </div>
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
      </CollapsibleSection>

      <CollapsibleSection
        id="communication"
        title={t('report.communicationPageTitle')}
        intro={t('report.communicationIntro')}
        defaultExpanded={false}
        sectionClassName={`${styles.communicationCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        contentClassName={styles.collapsibleReferenceContent}
        persistNamespace="report"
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
        sectionClassName={`${styles.section} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        contentClassName={styles.collapsibleReferenceContent}
        persistNamespace="report"
      >
        <ul className={styles.resourcesList}>
          {resourceCitationsList.map((cite, i) => (
            <li key={i}>{cite}</li>
          ))}
        </ul>
      </CollapsibleSection>
      </div>

      <div id="chapter-reference" className={styles.reportChapter}>
        <p className={styles.reportChapterKicker}>{t('report.chapterReferenceTitle')}</p>

      <CollapsibleSection
        id="understanding-scores"
        title={t('report.understandingScores')}
        intro={t('report.understandingScoresIntro')}
        defaultExpanded={false}
        sectionClassName={`${styles.section} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
        contentClassName={styles.collapsibleReferenceContent}
        persistNamespace="report"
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

      <section
        id="report-limitations"
        className={`${styles.limitationsCard} ${clinicalOnly ? styles.clinicalHidden : ''}`.trim()}
      >
        <h2 className={styles.limitationsTitle}>{t('report.limitationsTitle')}</h2>
        <p className={styles.limitationsIntro}>{t('report.limitationsIntro')}</p>
        <p className={styles.limitationsMuted}>{t('report.dsmNotApiBody')}</p>
        {report.assessmentsIncluded && report.assessmentsIncluded.length > 0 ? (
          notMeasuredAssessments.length > 0 ? (
            <>
              <h3 className={styles.limitationsSub}>{t('report.notMeasuredTitle')}</h3>
              <p className={styles.limitationsMuted}>{t('report.notMeasuredIntro')}</p>
              <ul className={styles.notMeasuredList}>
                {notMeasuredAssessments.slice(0, 18).map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
              {notMeasuredAssessments.length > 18 ? (
                <p className={styles.limitationsMuted}>
                  {t('report.notMeasuredTruncated', { count: notMeasuredAssessments.length - 18 })}
                </p>
              ) : null}
            </>
          ) : (
            <p className={styles.limitationsMuted}>{t('report.notMeasuredNone')}</p>
          )
        ) : null}
      </section>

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
        {report.auditMeta ? (
          <p className={styles.reportDocumentFooterMuted}>
            {t('report.footerAuditLine', {
              schema: report.auditMeta.questionnaireSchemaVersion,
              api: report.auditMeta.apiVersion,
              fp: report.auditMeta.batteryFingerprint,
              session: report.auditMeta.questionnaireResponseId,
            })}
          </p>
        ) : null}
      </footer>

        </main>
      </div>

        </>
      )}

      {showBackToTop ? (
        <button
          type="button"
          className={styles.backToTop}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          {t('report.backToTop')}
        </button>
      ) : null}
      {viewMode === 'report' ? (
        <div className={styles.mobileTocWrap}>
          <button
            type="button"
            className={styles.mobileTocBtn}
            onClick={() => setShowMobileToc((v) => !v)}
            aria-expanded={showMobileToc}
            aria-controls="mobile-report-sections"
          >
            {showMobileToc ? t('report.mobileSectionsClose') : t('report.mobileSectionsOpen')}
          </button>
          {showMobileToc ? (
            <nav id="mobile-report-sections" className={styles.mobileTocPanel} aria-label={t('report.tocAriaLabel')}>
              <ul className={styles.mobileTocList}>
                {tocEntries.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className={`${styles.mobileTocLink} ${activeTocId === item.id ? styles.mobileTocLinkActive : ''}`.trim()}
                      aria-current={activeTocId === item.id ? 'location' : undefined}
                      onClick={() => {
                        setActiveTocId(item.id);
                        setShowMobileToc(false);
                      }}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
