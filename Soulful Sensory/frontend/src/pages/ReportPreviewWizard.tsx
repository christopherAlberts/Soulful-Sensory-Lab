/**
 * Admin-only: answer the selected assessment battery, then open a live report preview.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { ASSESSMENT_TYPES, ASSESSMENT_IDS, type AssessmentId } from '../config/assessments';
import { hintForStandardizedItem } from '../config/questionnaireItemHints';
import { FlaggedReviewModal, RiskAcknowledgmentModal } from '../components/Questionnaire/QuestionnaireGates';
import { FlagIcon } from '../components/Questionnaire/FlagIcon';
import { sensoryCategoryDisplayLabel } from '../config/sensoryCategoryLabels';
import { SENSORY_SCALE_PRESET_LABELS } from '../config/sensoryScalePresets';
import type { ReportProps } from './Report';
import styles from './Questionnaire.module.css';

type PreviewApiPayload = NonNullable<ReportProps['previewReport']>;

const PREVIEW_HANDOFF_KEY = 'ss:admin-report-preview';
const WIZARD_DRAFT_KEY = 'ss:admin-preview-wizard-draft';
const ADMIN_PREVIEW_RESUME_KEY = 'ss:admin-preview-resume';

type WizardFlagHint =
  | { phase: 'sensory'; questionId: string }
  | { phase: 'sentiment'; questionId: string }
  | { phase: 'standardized'; assessmentId: string; questionId: string };

interface WizardDraft {
  assessmentsParam: string;
  answeredMap: Record<string, number>;
  sentimentMap: Record<string, number>;
  standardizedMap: Record<string, Record<string, number>>;
  sectionOrder: string[];
  currentSectionIndex: number;
  sentimentIndex: number;
  standardizedQuestionIdx: number;
  flaggedForReview?: WizardFlagHint[];
  /** Sensory items advanced past without an answer (admin preview queue only). */
  deferredSensoryQuestionIds?: string[];
  ts: number;
}

function wizardResumeHintKey(h: WizardFlagHint): string {
  if (h.phase === 'sensory') return `s:${h.questionId}`;
  if (h.phase === 'sentiment') return `m:${h.questionId}`;
  return `t:${h.assessmentId}:${h.questionId}`;
}

const STANDARDIZED_IDS = [
  'phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2',
  'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'intero', 'burnout', 'asrs', 'tas20', 'ders16', 'minispin',
  'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10', 'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang',
  'cesd20', 'tipi', 'pcptsd5', 'audit10', 'minipip20', 'phq15', 'pss10',
] as const;

const DEFAULT_SECTION_ORDER = [
  'sensory', 'sentiment', 'phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi',
  'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'intero', 'burnout',
];

interface SentimentQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
  scoringKey: string | null;
}

interface StandardizedQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
}

interface SensoryQuestion {
  id: string;
  questionText: string;
  helpText?: string | null;
  category: string;
  scoringType: string;
  scalePreset?: string;
  allowNotApplicable?: boolean;
  scaleLabels?: string | null;
}

interface WizardState {
  assessments: string[];
  sectionOrder: string[];
  sensoryUnanswered: SensoryQuestion[];
  sensoryFlowOrderIds?: string[];
  standardizedQuestions: Record<string, StandardizedQuestion[]>;
  sentimentQuestions: SentimentQuestion[] | null;
}

/** Tracks sensory forward steps so Back can undo answers and flagged skips (deferred). */
type SensoryNavStep = { kind: 'answered'; id: string } | { kind: 'deferred'; id: string };

function isHighRiskStandardized(aid: string, qid: string, value: number | null): boolean {
  if (value === null) return false;
  if (aid === 'phq9' && qid === 'phq9_q9' && value > 0) return true;
  if (aid === 'asq' && qid.startsWith('asq_') && value >= 1) return true;
  return false;
}

function normalizeScaleValue(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function scaleOptionChecked(response: number | null, option: number): boolean {
  const r = normalizeScaleValue(response);
  if (r === null) return false;
  return r === option;
}

function normalizeAnsweredMap(raw: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const r = normalizeScaleValue(v);
    if (r !== null) out[k] = r;
  }
  return out;
}

function sensoryLabels(q: SensoryQuestion): string[] {
  if (q.scaleLabels) {
    try {
      const arr = JSON.parse(q.scaleLabels) as unknown;
      if (Array.isArray(arr) && arr.length >= 5) return arr.map(String);
    } catch {
      /* ignore */
    }
  }
  const preset = (q.scalePreset && SENSORY_SCALE_PRESET_LABELS[q.scalePreset]) || SENSORY_SCALE_PRESET_LABELS.LIKERT;
  return preset;
}

export default function ReportPreviewWizard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const assessmentsParam = searchParams.get('assessments') || 'sensory,sentiment';
  /** Stable reference when the URL param is unchanged — avoids re-running load/init on every render. */
  const assessmentsEffective = useMemo((): AssessmentId[] => {
    const list = assessmentsParam
      .split(',')
      .map((s) => s.trim())
      .filter((id): id is AssessmentId => ASSESSMENT_IDS.includes(id as AssessmentId));
    return list.length > 0 ? list : (['sensory', 'sentiment'] as AssessmentId[]);
  }, [assessmentsParam]);

  const [wizardData, setWizardData] = useState<WizardState | null>(null);
  const [answeredMap, setAnsweredMap] = useState<Record<string, number>>({});
  const [sentimentMap, setSentimentMap] = useState<Record<string, number>>({});
  const [standardizedMap, setStandardizedMap] = useState<Record<string, Record<string, number>>>({});
  const [sectionOrder, setSectionOrder] = useState<string[]>(DEFAULT_SECTION_ORDER);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [sentimentIndex, setSentimentIndex] = useState(0);
  const [standardizedQuestionIdx, setStandardizedQuestionIdx] = useState(0);
  const [response, setResponse] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [riskGate, setRiskGate] = useState<{ riskKey: string; onConfirm: () => void } | null>(null);
  const [hintOpenId, setHintOpenId] = useState<string | null>(null);
  const [flaggedReviewOpen, setFlaggedReviewOpen] = useState(false);
  const [flaggedForReview, setFlaggedForReview] = useState<WizardFlagHint[]>([]);
  const [deferredSensoryIds, setDeferredSensoryIds] = useState<string[]>([]);
  /** Bumps when sensoryNavStackRef changes so Back visibility updates. */
  const [sensoryNavEpoch, setSensoryNavEpoch] = useState(0);
  const pendingPreviewPayloadRef = useRef<{
    sm: Record<string, number>;
    stdM: Record<string, Record<string, number>>;
  } | null>(null);
  const riskAckedRef = useRef<Set<string>>(new Set());
  const initSectionDone = useRef(false);
  const answeredSensoryRef = useRef<Record<string, number>>({});
  const draftRestoreRef = useRef<WizardDraft | null>(null);
  /** After sensory "back", the answer is removed from the map to re-queue the question; restore UI selection once. */
  const sensoryBackPrefillRef = useRef<{ questionId: string; value: number } | null>(null);
  const sensoryNavStackRef = useRef<SensoryNavStep[]>([]);

  const refresh = useCallback(
    async (map: Record<string, number>, deferred: string[] = []) => {
      const data = await api<WizardState>('/report-preview/wizard-state', {
        method: 'POST',
        body: JSON.stringify({
          assessments: assessmentsEffective,
          answeredMap: map,
          ...(deferred.length > 0 ? { deferredSensoryQuestionIds: deferred } : {}),
        }),
      });
      setWizardData(data);
      setSectionOrder(data.sectionOrder?.length ? data.sectionOrder : DEFAULT_SECTION_ORDER);
      return data;
    },
    [assessmentsEffective]
  );

  useEffect(() => {
    initSectionDone.current = false;
    draftRestoreRef.current = null;
    setLoading(true);
    setError(null);
    let draft: WizardDraft | null = null;
    try {
      const raw = localStorage.getItem(WIZARD_DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as WizardDraft;
        if (d.assessmentsParam === assessmentsParam && d.answeredMap && typeof d.answeredMap === 'object') {
          draft = d;
        }
      }
    } catch {
      /* ignore */
    }
    draftRestoreRef.current = draft;
    const seed = draft ? normalizeAnsweredMap(draft.answeredMap as Record<string, unknown>) : {};
    if (draft?.flaggedForReview && Array.isArray(draft.flaggedForReview)) {
      const flags: WizardFlagHint[] = [];
      for (const raw of draft.flaggedForReview) {
        if (raw && typeof raw === 'object' && 'phase' in raw) flags.push(raw as WizardFlagHint);
      }
      setFlaggedForReview(flags);
    } else {
      setFlaggedForReview([]);
    }
    if (draft?.sentimentMap && typeof draft.sentimentMap === 'object') {
      setSentimentMap({ ...draft.sentimentMap });
    }
    if (draft?.standardizedMap && typeof draft.standardizedMap === 'object') {
      setStandardizedMap({ ...draft.standardizedMap });
    }
    if (draft?.sectionOrder?.length) {
      setSectionOrder([...draft.sectionOrder]);
    }
    let initialDeferred: string[] = [];
    if (draft?.deferredSensoryQuestionIds && Array.isArray(draft.deferredSensoryQuestionIds)) {
      initialDeferred = draft.deferredSensoryQuestionIds.map(String).filter((s) => s.length > 0);
    }
    setDeferredSensoryIds(initialDeferred);
    sensoryNavStackRef.current = [];
    setSensoryNavEpoch((e) => e + 1);
    setAnsweredMap(seed);
    answeredSensoryRef.current = seed;
    refresh(seed, initialDeferred)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [assessmentsParam, refresh]);

  const currentSection = sectionOrder[currentSectionIndex];
  const isStandardizedSection =
    currentSection && STANDARDIZED_IDS.includes(currentSection as (typeof STANDARDIZED_IDS)[number]);

  const sensoryUnanswered = wizardData?.sensoryUnanswered ?? [];
  const sentimentQuestions = wizardData?.sentimentQuestions ?? null;
  const standardizedQuestions = wizardData?.standardizedQuestions ?? {};

  const totalStandardizedQuestions = sectionOrder
    .filter((id) => STANDARDIZED_IDS.includes(id as (typeof STANDARDIZED_IDS)[number]))
    .reduce((sum, id) => sum + (standardizedQuestions[id]?.length ?? 0), 0);

  const totalSteps =
    (sectionOrder.includes('sensory') ? Object.keys(answeredMap).length + sensoryUnanswered.length : 0) +
    (sentimentQuestions?.length ?? 0) +
    totalStandardizedQuestions;

  useEffect(() => {
    if (!wizardData || loading || initSectionDone.current) return;
    const qs = wizardData.sensoryUnanswered || [];
    const stdQ = wizardData.standardizedQuestions || {};
    const sentQ = wizardData.sentimentQuestions || [];
    const order = wizardData.sectionOrder?.length ? wizardData.sectionOrder : sectionOrder;

    const draft = draftRestoreRef.current;
    if (draft && draft.assessmentsParam === assessmentsParam) {
      const i = Math.min(Math.max(0, draft.currentSectionIndex), Math.max(0, order.length - 1));
      const sec = order[i];
      const secValid =
        (sec === 'sensory' && qs.length > 0) ||
        (sec === 'sentiment' && sentQ.length > 0) ||
        (STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number]) && (stdQ[sec]?.length ?? 0) > 0);

      if (secValid) {
        setCurrentSectionIndex(i);
        const si = Math.min(Math.max(0, draft.sentimentIndex), Math.max(0, sentQ.length - 1));
        let sti = 0;
        if (STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number])) {
          const list = stdQ[sec] || [];
          sti = Math.min(Math.max(0, draft.standardizedQuestionIdx), Math.max(0, list.length - 1));
        }
        setSentimentIndex(si);
        setStandardizedQuestionIdx(sti);

        if (sec === 'sensory' && qs[0]) {
          setResponse(draft.answeredMap[qs[0].id] ?? null);
        } else if (sec === 'sentiment' && sentQ[si]) {
          const sq = sentQ[si];
          setResponse(draft.sentimentMap[sq.id] ?? null);
        } else if (STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number])) {
          const list = stdQ[sec] || [];
          const stdqq = list[sti];
          const v = stdqq ? draft.standardizedMap[sec]?.[stdqq.id] : undefined;
          setResponse(v === undefined ? null : v);
        }

        initSectionDone.current = true;
        draftRestoreRef.current = null;
        return;
      }
      draftRestoreRef.current = null;
    }

    for (let j = 0; j < order.length; j++) {
      const sec = order[j];
      if (sec === 'sensory') {
        if (qs.length > 0) {
          setCurrentSectionIndex(j);
          setResponse(null);
          initSectionDone.current = true;
          return;
        }
        continue;
      }
      if (sec === 'sentiment' && sentQ.length > 0) {
        setCurrentSectionIndex(j);
        setSentimentIndex(0);
        setResponse(sentimentMap[sentQ[0]?.id] ?? null);
        initSectionDone.current = true;
        return;
      }
      if (STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number])) {
        const list = stdQ[sec] || [];
        if (list.length > 0) {
          setCurrentSectionIndex(j);
          setStandardizedQuestionIdx(0);
          setResponse(standardizedMap[sec]?.[list[0].id] ?? null);
          initSectionDone.current = true;
          return;
        }
      }
    }
    initSectionDone.current = true;
  }, [wizardData, loading, sectionOrder, sentimentMap, standardizedMap, assessmentsParam]);

  const currentSensoryQuestionId = sensoryUnanswered[0]?.id;
  useEffect(() => {
    if (currentSection !== 'sensory' || !currentSensoryQuestionId) return;
    const fromMap = normalizeScaleValue(answeredMap[currentSensoryQuestionId]);
    if (fromMap !== null) {
      setResponse(fromMap);
      return;
    }
    const pre = sensoryBackPrefillRef.current;
    if (pre && pre.questionId === currentSensoryQuestionId) {
      setResponse(pre.value);
      sensoryBackPrefillRef.current = null;
      return;
    }
    setResponse(null);
  }, [currentSection, currentSensoryQuestionId, answeredMap]);

  const advanceToNextSection = (
    nextSentiment?: Record<string, number>,
    nextStd?: Record<string, Record<string, number>>
  ) => {
    const sm = nextSentiment ?? sentimentMap;
    const stdM = nextStd ?? standardizedMap;
    let idx = currentSectionIndex + 1;
    const order = sectionOrder;
    while (idx < order.length) {
      const sec = order[idx];
      if (sec === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0) {
        setCurrentSectionIndex(idx);
        setSentimentIndex(0);
        setResponse(sm[sentimentQuestions[0].id] ?? null);
        return;
      }
      if (STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number])) {
        const qs = standardizedQuestions[sec] || [];
        if (qs.length > 0) {
          setCurrentSectionIndex(idx);
          setStandardizedQuestionIdx(0);
          setResponse(stdM[sec]?.[qs[0].id] ?? null);
          return;
        }
      }
      if (sec === 'sensory' && order.includes('sensory')) {
        const sq = wizardData?.sensoryUnanswered ?? [];
        if (sq.length > 0) {
          setCurrentSectionIndex(idx);
          setResponse(null);
          return;
        }
      }
      idx++;
    }
    if (flaggedForReview.length > 0) {
      pendingPreviewPayloadRef.current = { sm, stdM };
      setFlaggedReviewOpen(true);
      return;
    }
    void finalizePreview(sm, stdM);
  };

  async function finalizePreview(
    sm: Record<string, number>,
    stdM: Record<string, Record<string, number>>
  ) {
    setSubmitting(true);
    setError(null);
    try {
      const data = await api<PreviewApiPayload>('/report-preview', {
        method: 'POST',
        body: JSON.stringify({
          assessments: assessmentsEffective,
          randomize: false,
          responses: {
            sensory: answeredSensoryRef.current,
            sentiment: sm,
            standardized: stdM,
          },
        }),
      });
      localStorage.setItem(PREVIEW_HANDOFF_KEY, JSON.stringify(data));
      try {
        localStorage.removeItem(WIZARD_DRAFT_KEY);
        localStorage.removeItem(ADMIN_PREVIEW_RESUME_KEY);
      } catch {
        /* ignore */
      }
      navigate(`/report/preview?assessments=${encodeURIComponent(assessmentsEffective.join(','))}&source=session`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build preview');
    } finally {
      setSubmitting(false);
    }
  }

  const goToWizardHint = useCallback(
    async (hint: WizardFlagHint) => {
      setFlaggedReviewOpen(false);
      pendingPreviewPayloadRef.current = null;
      const order = wizardData?.sectionOrder?.length ? wizardData.sectionOrder : sectionOrder;
      const flowIds = wizardData?.sensoryFlowOrderIds ?? [];

      if (hint.phase === 'sensory') {
        const idx = flowIds.indexOf(hint.questionId);
        const next = { ...answeredMap };
        const dropIds = idx >= 0 ? flowIds.slice(idx) : [hint.questionId];
        const drop = new Set(dropIds);
        const nextDeferred = deferredSensoryIds.filter((id) => !drop.has(id));
        if (idx >= 0) {
          for (const id of flowIds.slice(idx)) {
            delete next[id];
          }
        } else {
          delete next[hint.questionId];
        }
        answeredSensoryRef.current = next;
        setDeferredSensoryIds(nextDeferred);
        setAnsweredMap(next);
        try {
          await refresh(next, nextDeferred);
        } catch {
          /* ignore */
        }
        const sensoryIdx = order.indexOf('sensory');
        if (sensoryIdx >= 0) {
          sensoryNavStackRef.current = [];
          setSensoryNavEpoch((e) => e + 1);
          setCurrentSectionIndex(sensoryIdx);
          setSentimentIndex(0);
          setStandardizedQuestionIdx(0);
          setResponse(null);
        }
        return;
      }

      if (hint.phase === 'sentiment' && sentimentQuestions?.length) {
        const qIdx = sentimentQuestions.findIndex((q) => q.id === hint.questionId);
        const secIdx = order.indexOf('sentiment');
        if (qIdx >= 0 && secIdx >= 0) {
          setCurrentSectionIndex(secIdx);
          setSentimentIndex(qIdx);
          setStandardizedQuestionIdx(0);
          setResponse(sentimentMap[hint.questionId] ?? null);
        }
        return;
      }

      if (hint.phase === 'standardized') {
        const list = standardizedQuestions[hint.assessmentId] || [];
        const qIdx = list.findIndex((q) => q.id === hint.questionId);
        const secIdx = order.indexOf(hint.assessmentId);
        if (qIdx >= 0 && secIdx >= 0) {
          setCurrentSectionIndex(secIdx);
          setStandardizedQuestionIdx(qIdx);
          setSentimentIndex(0);
          const v = standardizedMap[hint.assessmentId]?.[hint.questionId];
          setResponse(v === undefined ? null : v);
        }
      }
    },
    [
      answeredMap,
      deferredSensoryIds,
      refresh,
      sectionOrder,
      sentimentMap,
      sentimentQuestions,
      standardizedMap,
      standardizedQuestions,
      wizardData?.sectionOrder,
      wizardData?.sensoryFlowOrderIds,
    ]
  );

  const toggleWizardFlag = (hint: WizardFlagHint) => {
    const k = wizardResumeHintKey(hint);
    setFlaggedForReview((prev) => {
      const i = prev.findIndex((h) => wizardResumeHintKey(h) === k);
      if (i >= 0) return prev.filter((_, j) => j !== i);
      return [...prev, hint];
    });
  };

  const submitSensory = async () => {
    const q = sensoryUnanswered[0];
    if (!q) return;
    const hintSensory: WizardFlagHint = { phase: 'sensory', questionId: q.id };
    const isFlaggedHere = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintSensory)
    );
    if (response === null) {
      if (!isFlaggedHere) return;
      setSubmitting(true);
      setError(null);
      try {
        const nextDeferred = deferredSensoryIds.includes(q.id) ? deferredSensoryIds : [...deferredSensoryIds, q.id];
        sensoryNavStackRef.current = [...sensoryNavStackRef.current, { kind: 'deferred', id: q.id }];
        setSensoryNavEpoch((e) => e + 1);
        setDeferredSensoryIds(nextDeferred);
        setResponse(null);
        const data = await refresh(answeredMap, nextDeferred);
        const nextUnanswered = data.sensoryUnanswered || [];
        if (nextUnanswered.length === 0 && currentSection === 'sensory') {
          sensoryNavStackRef.current = [];
          setSensoryNavEpoch((e) => e + 1);
          advanceToNextSection();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const nextDeferred = deferredSensoryIds.filter((id) => id !== q.id);
      sensoryNavStackRef.current = [...sensoryNavStackRef.current, { kind: 'answered', id: q.id }];
      setSensoryNavEpoch((e) => e + 1);
      setDeferredSensoryIds(nextDeferred);
      const nextMap = { ...answeredMap, [q.id]: response };
      answeredSensoryRef.current = nextMap;
      setAnsweredMap(nextMap);
      setResponse(null);
      const data = await refresh(nextMap, nextDeferred);
      const nextUnanswered = data.sensoryUnanswered || [];
      if (nextUnanswered.length === 0 && currentSection === 'sensory') {
        sensoryNavStackRef.current = [];
        setSensoryNavEpoch((e) => e + 1);
        advanceToNextSection();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  const submitSentiment = async () => {
    if (!sentimentQuestions?.[sentimentIndex]) return;
    const sq = sentimentQuestions[sentimentIndex];
    const hintSent: WizardFlagHint = { phase: 'sentiment', questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintSent)
    );
    if (response === null) {
      if (!isFlaggedHere) return;
      setSubmitting(true);
      try {
        const nextIdx = sentimentIndex + 1;
        if (nextIdx >= sentimentQuestions.length) {
          advanceToNextSection(sentimentMap);
        } else {
          setSentimentIndex(nextIdx);
          const nextSq = sentimentQuestions[nextIdx];
          setResponse(sentimentMap[nextSq.id] ?? null);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const updated = { ...sentimentMap, [sq.id]: response };
    setSentimentMap(updated);
    setSubmitting(true);
    try {
      if (sentimentIndex + 1 >= sentimentQuestions.length) {
        advanceToNextSection(updated);
      } else {
        const nextIdx = sentimentIndex + 1;
        setSentimentIndex(nextIdx);
        const nextSq = sentimentQuestions[nextIdx];
        setResponse(updated[nextSq.id] ?? null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  async function submitStandardizedInner() {
    if (!currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
    const hintStd: WizardFlagHint = { phase: 'standardized', assessmentId: aid, questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintStd)
    );
    if (response === null) {
      if (!isFlaggedHere) return;
      setSubmitting(true);
      try {
        const isLast = standardizedQuestionIdx + 1 >= qs.length;
        if (isLast) {
          advanceToNextSection(undefined, standardizedMap);
        } else {
          const nextQ = qs[standardizedQuestionIdx + 1];
          setStandardizedQuestionIdx((i) => i + 1);
          setResponse(standardizedMap[aid]?.[nextQ.id] ?? null);
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const updatedMap = { ...standardizedMap };
    if (!updatedMap[aid]) updatedMap[aid] = {};
    updatedMap[aid] = { ...updatedMap[aid], [sq.id]: response };
    setStandardizedMap(updatedMap);
    setSubmitting(true);
    try {
      const isLast = standardizedQuestionIdx + 1 >= qs.length;
      if (isLast) {
        advanceToNextSection(undefined, updatedMap);
      } else {
        const nextQ = qs[standardizedQuestionIdx + 1];
        setStandardizedQuestionIdx((i) => i + 1);
        setResponse(updatedMap[aid]?.[nextQ.id] ?? null);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const submitStandardized = async () => {
    if (!currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
    const hintStd: WizardFlagHint = { phase: 'standardized', assessmentId: aid, questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintStd)
    );
    if (response === null && !isFlaggedHere) return;
    const riskKey = `${aid}:${sq.id}`;
    if (
      response !== null &&
      isHighRiskStandardized(aid, sq.id, response) &&
      !riskAckedRef.current.has(riskKey)
    ) {
      setRiskGate({
        riskKey,
        onConfirm: () => {
          riskAckedRef.current.add(riskKey);
          setRiskGate(null);
          void submitStandardizedInner();
        },
      });
      return;
    }
    await submitStandardizedInner();
  };

  const persistWizardDraft = useCallback(() => {
    try {
      localStorage.setItem(
        WIZARD_DRAFT_KEY,
        JSON.stringify({
          assessmentsParam,
          answeredMap,
          sentimentMap,
          standardizedMap,
          sectionOrder,
          currentSectionIndex,
          sentimentIndex,
          standardizedQuestionIdx,
          flaggedForReview,
          deferredSensoryQuestionIds: deferredSensoryIds,
          ts: Date.now(),
        })
      );
    } catch {
      /* ignore */
    }
  }, [
    assessmentsParam,
    answeredMap,
    sentimentMap,
    standardizedMap,
    sectionOrder,
    currentSectionIndex,
    sentimentIndex,
    standardizedQuestionIdx,
    flaggedForReview,
    deferredSensoryIds,
  ]);

  const exitToAdmin = useCallback(() => {
    persistWizardDraft();
    navigate('/admin');
  }, [navigate, persistWizardDraft]);

  const wizardTopBar = (
    <nav className={`${styles.topBar} ${styles.topBarSingle}`} aria-label={t('questionnaire.previewLeaveNav')}>
      <button type="button" className={styles.topBarButton} onClick={() => exitToAdmin()}>
        {t('questionnaire.previewBackToAdmin')}
      </button>
    </nav>
  );

  if (loading && !wizardData) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>{t('questionnaire.loading')}</div>
      </div>
    );
  }

  if (error && !wizardData) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <p style={{ color: 'var(--error)' }}>{error}</p>
          <Link to="/admin" className={styles.secondary}>
            Back to Admin
          </Link>
        </div>
      </div>
    );
  }

  const riskModalEl = riskGate ? (
    <RiskAcknowledgmentModal
      title={t('questionnaire.riskModalTitle')}
      body={t('questionnaire.riskModalBody')}
      resources={t('questionnaire.riskModalResources')}
      acknowledgeLabel={t('questionnaire.riskModalAcknowledge')}
      continueLabel={t('questionnaire.riskModalContinue')}
      onContinue={riskGate.onConfirm}
      onCancel={() => setRiskGate(null)}
    />
  ) : null;

  const flaggedReviewModalEl = flaggedReviewOpen ? (
    <FlaggedReviewModal
      title={t('questionnaire.flaggedReviewTitle')}
      intro={t('questionnaire.flaggedReviewIntro', { count: flaggedForReview.length })}
      onReviewFlagged={() => {
        const first = flaggedForReview[0];
        if (first) void goToWizardHint(first);
        else setFlaggedReviewOpen(false);
      }}
      onContinueFinish={() => {
        const p = pendingPreviewPayloadRef.current;
        pendingPreviewPayloadRef.current = null;
        setFlaggedReviewOpen(false);
        if (p) void finalizePreview(p.sm, p.stdM);
      }}
      onClearAndFinish={() => {
        setFlaggedForReview([]);
        const p = pendingPreviewPayloadRef.current;
        pendingPreviewPayloadRef.current = null;
        setFlaggedReviewOpen(false);
        if (p) void finalizePreview(p.sm, p.stdM);
      }}
      reviewLabel={t('questionnaire.flaggedReviewReview')}
      continueLabel={t('questionnaire.flaggedReviewContinue')}
      clearLabel={t('questionnaire.flaggedReviewClear')}
    />
  ) : null;

  let currentStep = 1;
  let stepsBefore = 0;
  for (let i = 0; i < currentSectionIndex; i++) {
    const s = sectionOrder[i];
    if (s === 'sensory') {
      const n = wizardData ? Object.keys(answeredMap).length + (wizardData.sensoryUnanswered?.length ?? 0) : 0;
      stepsBefore += Math.max(n, 0);
    } else if (s === 'sentiment') stepsBefore += sentimentQuestions?.length ?? 0;
    else if (STANDARDIZED_IDS.includes(s as (typeof STANDARDIZED_IDS)[number])) stepsBefore += standardizedQuestions[s]?.length ?? 0;
  }
  if (currentSection === 'sensory' && sensoryUnanswered[0]) {
    currentStep = stepsBefore + Object.keys(answeredMap).length + 1;
  } else if (currentSection === 'sentiment') {
    currentStep = stepsBefore + sentimentIndex + 1;
  } else if (isStandardizedSection) {
    currentStep = stepsBefore + standardizedQuestionIdx + 1;
  }

  const activeSectionsCount = sectionOrder.filter((s) => {
    if (s === 'sensory') return sectionOrder.includes('sensory');
    if (s === 'sentiment') return (sentimentQuestions?.length ?? 0) > 0;
    if (STANDARDIZED_IDS.includes(s as (typeof STANDARDIZED_IDS)[number])) return (standardizedQuestions[s]?.length ?? 0) > 0;
    return false;
  }).length;

  if (currentSection === 'sensory' && sensoryUnanswered[0]) {
    const q = sensoryUnanswered[0];
    const categoryLabel = sensoryCategoryDisplayLabel(t, q.category);
    const labels = sensoryLabels(q);
    const max = q.allowNotApplicable ? 6 : 5;
    const options = Array.from({ length: max }, (_, i) => i + 1);
    const hintSensory: WizardFlagHint = { phase: 'sensory', questionId: q.id };
    const isFlaggedSensory = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintSensory)
    );
    void sensoryNavEpoch;
    const canWizardSensoryBack = sensoryNavStackRef.current.length > 0;
    const wizardSensoryBack = () => {
      const stack = sensoryNavStackRef.current;
      if (stack.length === 0) return;
      const pop = stack[stack.length - 1];
      sensoryNavStackRef.current = stack.slice(0, -1);
      setSensoryNavEpoch((e) => e + 1);
      if (pop.kind === 'answered') {
        const saved = normalizeScaleValue(answeredMap[pop.id]);
        if (saved !== null) {
          sensoryBackPrefillRef.current = { questionId: pop.id, value: saved };
        }
        const next = { ...answeredMap };
        delete next[pop.id];
        answeredSensoryRef.current = next;
        setAnsweredMap(next);
        void refresh(next, deferredSensoryIds);
      } else {
        const nextDef = deferredSensoryIds.filter((id) => id !== pop.id);
        setDeferredSensoryIds(nextDef);
        void refresh(answeredMap, nextDef);
      }
    };
    return (
      <>
        {flaggedReviewModalEl}
        <div className={styles.page} role="main">
          {wizardTopBar}
          <p className={styles.progressText}>
            Admin preview · Sensory · {t('questionnaire.stepXofY', { current: currentStep, total: Math.max(totalSteps, 1) })}
          </p>
          {error ? (
            <div className={styles.card} style={{ borderColor: 'var(--error)', marginBottom: '1rem' }}>
              {error}
            </div>
          ) : null}
          <div className={styles.card}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionLabel}>{categoryLabel}</span>
            </div>
            <h2 className={styles.question}>{q.questionText}</h2>
            {q.helpText ? <p className={styles.helpText}>{q.helpText}</p> : null}
            <p className={styles.category}>{categoryLabel}</p>
            <div className={styles.scale}>
              {options.map((n) => (
                <label key={n} className={styles.option}>
                  <input
                    type="radio"
                    name="sensory"
                    value={n}
                    checked={scaleOptionChecked(response, n)}
                    onChange={() => setResponse(n)}
                  />
                  <span className={styles.optionNum}>{n}</span>
                  <span className={styles.optionLabel}>
                    {n === 6 ? 'N/A' : labels[n - 1] ?? `—`}
                  </span>
                </label>
              ))}
            </div>
            <div className={styles.questionCardTools}>
              <button
                type="button"
                className={isFlaggedSensory ? `${styles.flagToggle} ${styles.flagToggleActive}` : styles.flagToggle}
                aria-pressed={isFlaggedSensory}
                onClick={() => toggleWizardFlag(hintSensory)}
              >
                <FlagIcon filled={isFlaggedSensory} className={styles.flagToggleIcon} />
                {isFlaggedSensory ? t('questionnaire.flaggedForReview') : t('questionnaire.flagForReview')}
              </button>
            </div>
            <div className={`${styles.actions} ${styles.actionsSticky}`}>
              <div className={styles.actionsNav}>
                {canWizardSensoryBack ? (
                  <button
                    type="button"
                    onClick={() => wizardSensoryBack()}
                    disabled={submitting}
                    className={styles.secondary}
                  >
                    {t('questionnaire.back')}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void submitSensory()}
                  disabled={(response === null && !isFlaggedSensory) || submitting}
                  className={styles.primary}
                >
                  {submitting ? t('questionnaire.saving') : t('questionnaire.next')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (currentSection === 'sentiment' && sentimentQuestions?.[sentimentIndex]) {
    const sq = sentimentQuestions[sentimentIndex];
    const sentimentOptions = Array.from({ length: sq.max - sq.min + 1 }, (_, i) => sq.min + i);
    const hintSent: WizardFlagHint = { phase: 'sentiment', questionId: sq.id };
    const isFlaggedSent = flaggedForReview.some(
      (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintSent)
    );
    return (
      <>
        {riskModalEl}
        {flaggedReviewModalEl}
        <div className={styles.page} role="main">
          {wizardTopBar}
          <p className={styles.progressText}>
            Admin preview · Mood · {t('questionnaire.stepXofY', { current: currentStep, total: Math.max(totalSteps, 1) })}
          </p>
          {error ? (
            <div className={styles.card} style={{ borderColor: 'var(--error)', marginBottom: '1rem' }}>
              {error}
            </div>
          ) : null}
          <div className={styles.card}>
            <h2 className={styles.question}>{sq.questionText}</h2>
            <div className={styles.scale}>
              {sentimentOptions.map((n) => (
                <label key={n} className={styles.option}>
                  <input
                    type="radio"
                    name="sentiment"
                    value={n}
                    checked={scaleOptionChecked(response, n)}
                    onChange={() => setResponse(n)}
                  />
                  <span className={styles.optionNum}>{n}</span>
                  <span className={styles.optionLabel}>{sq.scale[n - sq.min] ?? n}</span>
                </label>
              ))}
            </div>
            <div className={styles.questionCardTools}>
              <button
                type="button"
                className={isFlaggedSent ? `${styles.flagToggle} ${styles.flagToggleActive}` : styles.flagToggle}
                aria-pressed={isFlaggedSent}
                onClick={() => toggleWizardFlag(hintSent)}
              >
                <FlagIcon filled={isFlaggedSent} className={styles.flagToggleIcon} />
                {isFlaggedSent ? t('questionnaire.flaggedForReview') : t('questionnaire.flagForReview')}
              </button>
            </div>
            <div className={`${styles.actions} ${styles.actionsSticky}`}>
              <div className={styles.actionsNav}>
                {sentimentIndex > 0 || currentSectionIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (sentimentIndex > 0) {
                        const prevSq = sentimentQuestions[sentimentIndex - 1];
                        setSentimentIndex((i) => i - 1);
                        setResponse(sentimentMap[prevSq.id] ?? null);
                      } else if (currentSectionIndex > 0) {
                        const prevSection = sectionOrder[currentSectionIndex - 1];
                        setCurrentSectionIndex((i) => i - 1);
                        if (prevSection === 'sensory') {
                          const flow = wizardData?.sensoryFlowOrderIds ?? [];
                          const answeredInOrder = flow.filter((id) => answeredMap[id] !== undefined);
                          const lastId = answeredInOrder[answeredInOrder.length - 1];
                          if (lastId) {
                            const st = sensoryNavStackRef.current;
                            if (st.length > 0) {
                              const top = st[st.length - 1];
                              if (top.kind === 'answered' && top.id === lastId) {
                                sensoryNavStackRef.current = st.slice(0, -1);
                                setSensoryNavEpoch((e) => e + 1);
                              }
                            }
                            const saved = normalizeScaleValue(answeredMap[lastId]);
                            if (saved !== null) {
                              sensoryBackPrefillRef.current = { questionId: lastId, value: saved };
                            }
                            const next = { ...answeredMap };
                            delete next[lastId];
                            answeredSensoryRef.current = next;
                            setAnsweredMap(next);
                            void refresh(next, deferredSensoryIds);
                          }
                        } else if (STANDARDIZED_IDS.includes(prevSection as (typeof STANDARDIZED_IDS)[number])) {
                          const prevQs = standardizedQuestions[prevSection] || [];
                          setStandardizedQuestionIdx(prevQs.length - 1);
                          const prevQ = prevQs[prevQs.length - 1];
                          setResponse(prevQ ? (standardizedMap[prevSection]?.[prevQ.id] ?? null) : null);
                        }
                      }
                    }}
                    className={styles.secondary}
                  >
                    {t('questionnaire.back')}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void submitSentiment()}
                  disabled={(response === null && !isFlaggedSent) || submitting}
                  className={styles.primary}
                >
                  {submitting
                    ? t('questionnaire.saving')
                    : sentimentIndex + 1 >= sentimentQuestions.length
                      ? t('questionnaire.complete')
                      : t('questionnaire.next')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (isStandardizedSection && currentSection) {
    const aid = currentSection;
    const stdQs = standardizedQuestions[aid] || [];
    const stdQ = stdQs[standardizedQuestionIdx];
    if (stdQ) {
      const options = Array.from({ length: stdQ.max - stdQ.min + 1 }, (_, i) => stdQ.min + i);
      const label = ASSESSMENT_TYPES[aid as keyof typeof ASSESSMENT_TYPES]?.label || aid;
      const meta = ASSESSMENT_TYPES[aid as keyof typeof ASSESSMENT_TYPES];
      const itemHint = hintForStandardizedItem(stdQ.id);
      const hintStd: WizardFlagHint = { phase: 'standardized', assessmentId: aid, questionId: stdQ.id };
      const isFlaggedStd = flaggedForReview.some(
        (h) => wizardResumeHintKey(h) === wizardResumeHintKey(hintStd)
      );
      return (
        <>
          {riskModalEl}
          {flaggedReviewModalEl}
          <div className={styles.page} role="main">
            {wizardTopBar}
            <p className={styles.progressText}>
              Admin preview · {label} · {t('questionnaire.sectionXofY', { current: currentSectionIndex + 1, total: Math.max(activeSectionsCount, 1) })}{' '}
              · {t('questionnaire.questionXofY', { current: standardizedQuestionIdx + 1, total: stdQs.length })} ·{' '}
              {t('questionnaire.stepXofY', { current: currentStep, total: Math.max(totalSteps, 1) })}
            </p>
            {error ? (
              <div className={styles.card} style={{ borderColor: 'var(--error)', marginBottom: '1rem' }}>
                {error}
              </div>
            ) : null}
            <div className={styles.card}>
              {standardizedQuestionIdx === 0 && meta ? (
                <div className={styles.sectionIntro}>
                  <p className={styles.sectionIntroText}>{meta.description}</p>
                  <p className={styles.estimatedMinutes}>{t('questionnaire.estimatedMinutes', { count: meta.estimatedMinutes })}</p>
                </div>
              ) : null}
              <h2 className={styles.question}>{stdQ.questionText}</h2>
              <p className={styles.helpText}>{t('questionnaire.standardizedHelp')}</p>
              {itemHint ? (
                <div className={styles.plainHint}>
                  <button
                    type="button"
                    className={styles.plainHintToggle}
                    aria-expanded={hintOpenId === stdQ.id}
                    onClick={() => setHintOpenId((id) => (id === stdQ.id ? null : stdQ.id))}
                  >
                    {t('questionnaire.plainLanguageToggle')}
                  </button>
                  {hintOpenId === stdQ.id ? <p className={styles.plainHintBody}>{itemHint}</p> : null}
                </div>
              ) : null}
              <div className={styles.scale}>
                {options.map((n) => (
                  <label key={n} className={styles.option}>
                    <input
                      type="radio"
                      name="standardized"
                      value={n}
                      checked={scaleOptionChecked(response, n)}
                      onChange={() => setResponse(n)}
                    />
                    <span className={styles.optionNum}>{n}</span>
                    <span className={styles.optionLabel}>{stdQ.scale[n - stdQ.min]}</span>
                  </label>
                ))}
              </div>
              <div className={styles.questionCardTools}>
                <button
                  type="button"
                  className={isFlaggedStd ? `${styles.flagToggle} ${styles.flagToggleActive}` : styles.flagToggle}
                  aria-pressed={isFlaggedStd}
                  onClick={() => toggleWizardFlag(hintStd)}
                >
                  <FlagIcon filled={isFlaggedStd} className={styles.flagToggleIcon} />
                  {isFlaggedStd ? t('questionnaire.flaggedForReview') : t('questionnaire.flagForReview')}
                </button>
              </div>
              <div className={`${styles.actions} ${styles.actionsSticky}`}>
                <div className={styles.actionsNav}>
                  {standardizedQuestionIdx > 0 || currentSectionIndex > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (standardizedQuestionIdx > 0) {
                          const prevQ = stdQs[standardizedQuestionIdx - 1];
                          setStandardizedQuestionIdx((i) => i - 1);
                          setResponse(standardizedMap[aid]?.[prevQ.id] ?? null);
                        } else if (currentSectionIndex > 0) {
                          const prevSection = sectionOrder[currentSectionIndex - 1];
                          setCurrentSectionIndex((i) => i - 1);
                          if (prevSection === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0) {
                            setSentimentIndex(sentimentQuestions.length - 1);
                            setResponse(
                              sentimentMap[sentimentQuestions[sentimentQuestions.length - 1].id] ?? null
                            );
                          } else if (prevSection === 'sensory') {
                            const flow = wizardData?.sensoryFlowOrderIds ?? [];
                            const answeredInOrder = flow.filter((id) => answeredMap[id] !== undefined);
                            const lastId = answeredInOrder[answeredInOrder.length - 1];
                            if (lastId) {
                              const st = sensoryNavStackRef.current;
                              if (st.length > 0) {
                                const top = st[st.length - 1];
                                if (top.kind === 'answered' && top.id === lastId) {
                                  sensoryNavStackRef.current = st.slice(0, -1);
                                  setSensoryNavEpoch((e) => e + 1);
                                }
                              }
                              const saved = normalizeScaleValue(answeredMap[lastId]);
                              if (saved !== null) {
                                sensoryBackPrefillRef.current = { questionId: lastId, value: saved };
                              }
                              const next = { ...answeredMap };
                              delete next[lastId];
                              answeredSensoryRef.current = next;
                              setAnsweredMap(next);
                              void refresh(next, deferredSensoryIds);
                            }
                          } else if (STANDARDIZED_IDS.includes(prevSection as (typeof STANDARDIZED_IDS)[number])) {
                            const prevQs = standardizedQuestions[prevSection] || [];
                            setStandardizedQuestionIdx(prevQs.length - 1);
                            const prevQ = prevQs[prevQs.length - 1];
                            setResponse(prevQ ? (standardizedMap[prevSection]?.[prevQ.id] ?? null) : null);
                          }
                        }
                      }}
                      className={styles.secondary}
                    >
                      {t('questionnaire.back')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void submitStandardized()}
                    disabled={(response === null && !isFlaggedStd) || submitting}
                    className={styles.primary}
                  >
                    {submitting
                      ? t('questionnaire.saving')
                      : standardizedQuestionIdx + 1 >= stdQs.length
                        ? t('questionnaire.complete')
                        : t('questionnaire.next')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      );
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <p>Preparing next section…</p>
        {error ? <p style={{ color: 'var(--error)' }}>{error}</p> : null}
        <Link to="/admin">Back to Admin</Link>
      </div>
    </div>
  );
}
