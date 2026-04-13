import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, resolveApiAssetUrl } from '../api/client';
import { ASSESSMENT_TYPES } from '../config/assessments';
import { hintForStandardizedItem } from '../config/questionnaireItemHints';
import {
  CompletionFeedbackModal,
  FlaggedReviewModal,
  RiskAcknowledgmentModal,
} from '../components/Questionnaire/QuestionnaireGates';
import { FlagIcon } from '../components/Questionnaire/FlagIcon';
import { sensoryCategoryDisplayLabel } from '../config/sensoryCategoryLabels';
import { SENSORY_SCALE_PRESET_LABELS } from '../config/sensoryScalePresets';
import styles from './Questionnaire.module.css';

function isHighRiskStandardized(aid: string, qid: string, value: number | null): boolean {
  if (value === null) return false;
  if (aid === 'phq9' && qid === 'phq9_q9' && value > 0) return true;
  if (aid === 'asq' && qid.startsWith('asq_') && value >= 1) return true;
  return false;
}

/** API / localStorage may provide string numbers; radios need strict match to option indices. */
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

function normalizeSentimentMap(raw: Record<string, unknown>): Record<string, number> {
  return normalizeAnsweredMap(raw);
}

function normalizeStandardizedMap(raw: Record<string, Record<string, unknown>>): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [aid, inner] of Object.entries(raw)) {
    const layer: Record<string, number> = {};
    for (const [qid, v] of Object.entries(inner)) {
      const r = normalizeScaleValue(v);
      if (r !== null) layer[qid] = r;
    }
    if (Object.keys(layer).length > 0) out[aid] = layer;
  }
  return out;
}

const STANDARDIZED_IDS = ['phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'intero', 'burnout', 'asrs', 'tas20', 'ders16', 'minispin', 'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10', 'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang', 'cesd20', 'tipi', 'pcptsd5', 'audit10', 'minipip20', 'phq15', 'pss10'] as const;
const DEFAULT_SECTION_ORDER = ['sensory', 'sentiment', 'phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'intero', 'burnout'];

interface SentimentQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
}

interface StandardizedQuestion {
  id: string;
  questionText: string;
  scale: string[];
  min: number;
  max: number;
}

interface Question {
  id: string;
  questionText: string;
  helpText?: string | null;
  category: string;
  scoringType: string;
  scalePreset?: string;
  scaleLabels?: string | null;
  scaleType?: string | null;
  allowNotApplicable?: boolean;
  allowFollowUp?: boolean;
}

type ImageChoiceOption = { label: string; imageUrl: string };
type SliderConfig = { min: number; max: number; step: number; minLabel?: string; maxLabel?: string };
type StructuredSelection = { selected?: number[]; ranking?: number[] };

function resolveScaleType(q: Question): 'Likert' | 'FreeText' | 'ImageChoice' | 'YesNo' | 'SingleChoice' | 'MultiSelect' | 'NumericSlider' | 'Ranking' {
  if (
    q.scaleType === 'FreeText' ||
    q.scaleType === 'ImageChoice' ||
    q.scaleType === 'YesNo' ||
    q.scaleType === 'SingleChoice' ||
    q.scaleType === 'MultiSelect' ||
    q.scaleType === 'NumericSlider' ||
    q.scaleType === 'Ranking'
  ) {
    return q.scaleType;
  }
  return 'Likert';
}

function parseImageChoiceOptions(scaleLabels?: string | null): ImageChoiceOption[] {
  if (!scaleLabels) return [];
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => (row && typeof row === 'object' ? row as Record<string, unknown> : null))
      .filter((row): row is Record<string, unknown> => !!row && typeof row.label === 'string' && typeof row.imageUrl === 'string')
      .map((row) => ({ label: String(row.label), imageUrl: String(row.imageUrl) }))
      .filter((row) => row.label.trim().length > 0);
  } catch {
    return [];
  }
}

function parseStringOptions(scaleLabels?: string | null): string[] {
  if (!scaleLabels) return [];
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { options?: unknown }).options)) {
      return (parsed as { options: unknown[] }).options
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

function parseSliderConfig(scaleLabels?: string | null): SliderConfig {
  if (!scaleLabels) return { min: 0, max: 10, step: 1 };
  try {
    const parsed = JSON.parse(scaleLabels) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { min: 0, max: 10, step: 1 };
    const rec = parsed as Record<string, unknown>;
    const minRaw = typeof rec.min === 'number' ? rec.min : Number(rec.min);
    const maxRaw = typeof rec.max === 'number' ? rec.max : Number(rec.max);
    const stepRaw = typeof rec.step === 'number' ? rec.step : Number(rec.step);
    const min = Number.isFinite(minRaw) ? Math.round(minRaw) : 0;
    const max = Number.isFinite(maxRaw) ? Math.round(maxRaw) : 10;
    const step = Number.isFinite(stepRaw) && stepRaw > 0 ? Math.round(stepRaw) : 1;
    return {
      min,
      max: max > min ? max : min + 1,
      step: step > 0 ? step : 1,
      minLabel: typeof rec.minLabel === 'string' ? rec.minLabel : '',
      maxLabel: typeof rec.maxLabel === 'string' ? rec.maxLabel : '',
    };
  } catch {
    return { min: 0, max: 10, step: 1 };
  }
}

function parseStructuredSelection(raw: string): StructuredSelection {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const rec = parsed as Record<string, unknown>;
    const selected = Array.isArray(rec.selected)
      ? rec.selected.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
      : undefined;
    const ranking = Array.isArray(rec.ranking)
      ? rec.ranking.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
      : undefined;
    return { selected, ranking };
  } catch {
    return {};
  }
}

function shouldUseTextAnswer(q: Question): boolean {
  const scaleType = resolveScaleType(q);
  return scaleType === 'FreeText' || scaleType === 'MultiSelect' || scaleType === 'Ranking' || !!q.allowFollowUp;
}

type ResumeHint =
  | { phase: 'sensory'; questionId: string }
  | { phase: 'sentiment'; questionId: string }
  | { phase: 'standardized'; assessmentId: string; questionId: string };

interface DraftPayload {
  standardizedMap?: Record<string, Record<string, number>>;
  sentimentMap?: Record<string, number>;
  answeredMap?: Record<string, number>;
  followUpMap?: Record<string, string>;
  resumeHint?: ResumeHint;
  flaggedForReview?: ResumeHint[];
  ts?: number;
}

function resumeHintKey(h: ResumeHint): string {
  if (h.phase === 'sensory') return `s:${h.questionId}`;
  if (h.phase === 'sentiment') return `m:${h.questionId}`;
  return `t:${h.assessmentId}:${h.questionId}`;
}

function parseResumeHint(raw: unknown): ResumeHint | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.phase === 'sensory' && typeof o.questionId === 'string') {
    return { phase: 'sensory', questionId: o.questionId };
  }
  if (o.phase === 'sentiment' && typeof o.questionId === 'string') {
    return { phase: 'sentiment', questionId: o.questionId };
  }
  if (
    o.phase === 'standardized' &&
    typeof o.questionId === 'string' &&
    typeof o.assessmentId === 'string'
  ) {
    return { phase: 'standardized', assessmentId: o.assessmentId, questionId: o.questionId };
  }
  return null;
}

interface AppliedResume {
  sectionIndex: number;
  sensoryIndex?: number;
  sentimentIndex?: number;
  standardizedIdx?: number;
  response: number | null;
  followUpText: string;
}

function applyResumeHint(
  hint: ResumeHint,
  order: string[],
  sensoryQs: Question[],
  moodQs: SentimentQuestion[] | null | undefined,
  stdMeta: Record<string, StandardizedQuestion[]>,
  answeredMap: Record<string, number>,
  followUps: Record<string, string>,
  sentimentMap: Record<string, number>,
  standardizedMap: Record<string, Record<string, number>>
): AppliedResume | null {
  const sectionIndex = order.findIndex((s) => {
    if (hint.phase === 'sensory') return s === 'sensory';
    if (hint.phase === 'sentiment') return s === 'sentiment';
    return s === hint.assessmentId;
  });
  if (sectionIndex < 0) return null;

  if (hint.phase === 'sensory') {
    if (sensoryQs.length === 0) return null;
    const idx = sensoryQs.findIndex((q) => q.id === hint.questionId);
    if (idx < 0) return null;
    const q = sensoryQs[idx];
    return {
      sectionIndex,
      sensoryIndex: idx,
      response: answeredMap[q.id] ?? null,
      followUpText: shouldUseTextAnswer(q) ? (followUps[q.id] ?? '') : '',
    };
  }

  if (hint.phase === 'sentiment') {
    const m = moodQs || [];
    if (m.length === 0) return null;
    const idx = m.findIndex((q) => q.id === hint.questionId);
    if (idx < 0) return null;
    const q = m[idx];
    return {
      sectionIndex,
      sentimentIndex: idx,
      response: sentimentMap[q.id] ?? null,
      followUpText: '',
    };
  }

  const list = stdMeta[hint.assessmentId];
  if (!list?.length) return null;
  const idx = list.findIndex((q) => q.id === hint.questionId);
  if (idx < 0) return null;
  const q = list[idx];
  const inner = standardizedMap[hint.assessmentId] || {};
  const v = inner[q.id];
  return {
    sectionIndex,
    standardizedIdx: idx,
    response: v === undefined ? null : v,
    followUpText: '',
  };
}

export default function Questionnaire() {
  const { responseId } = useParams<{ responseId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [sentimentQuestions, setSentimentQuestions] = useState<SentimentQuestion[] | null>(null);
  const [answeredMap, setAnsweredMap] = useState<Record<string, number>>({});
  const [sentimentMap, setSentimentMap] = useState<Record<string, number>>({});
  const [followUpMap, setFollowUpMap] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentimentIndex, setSentimentIndex] = useState(0);
  const [response, setResponse] = useState<number | null>(null);
  const [followUpText, setFollowUpText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [sectionOrder, setSectionOrder] = useState<string[]>(DEFAULT_SECTION_ORDER);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [standardizedQuestions, setStandardizedQuestions] = useState<Record<string, StandardizedQuestion[]>>({});
  const [standardizedMap, setStandardizedMap] = useState<Record<string, Record<string, number>>>({});
  const [standardizedQuestionIdx, setStandardizedQuestionIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [riskGate, setRiskGate] = useState<{ riskKey: string; onConfirm: () => void } | null>(null);
  const [completionOpen, setCompletionOpen] = useState(false);
  const [flaggedReviewOpen, setFlaggedReviewOpen] = useState(false);
  const [flaggedForReview, setFlaggedForReview] = useState<ResumeHint[]>([]);
  const [sectionAnnounce, setSectionAnnounce] = useState('');
  const [hintOpenId, setHintOpenId] = useState<string | null>(null);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [expandedImage, setExpandedImage] = useState<{ src: string; alt: string } | null>(null);
  const pendingCompleteRef = useRef<{
    sentiment?: Record<string, number>;
    standardized?: Record<string, Record<string, number>>;
  } | null>(null);
  const riskAckedRef = useRef<Set<string>>(new Set());

  const currentSection = sectionOrder[currentSectionIndex];
  const isStandardizedSection = currentSection && STANDARDIZED_IDS.includes(currentSection as typeof STANDARDIZED_IDS[number]);
  const totalStandardizedQuestions = sectionOrder
    .filter((id) => STANDARDIZED_IDS.includes(id as typeof STANDARDIZED_IDS[number]))
    .reduce((sum, id) => sum + (standardizedQuestions[id]?.length ?? 0), 0);
  const totalSteps = allQuestions.length + (sentimentQuestions?.length ?? 0) + totalStandardizedQuestions;

  useEffect(() => {
    if (!expandedImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedImage]);

  useEffect(() => {
    if (!responseId) return;
    api<{
      completed: boolean;
      questions: Question[];
      answered?: { questionId: string; response: number; followUpText?: string }[];
      assessments?: string[];
      sectionOrder?: string[];
      sentimentQuestions?: SentimentQuestion[] | null;
      standardizedQuestions?: Record<string, StandardizedQuestion[]>;
      standardizedAnswers?: Record<string, Record<string, number>>;
    }>(`/questionnaire/${responseId}`)
      .then((data) => {
        if (data.completed) {
          setCompleted(true);
          return;
        }
        const qs = data.questions || [];
        const ans: Record<string, number> = {};
        const followUps: Record<string, string> = {};
        (data.answered || []).forEach((a: { questionId: string; response: number; followUpText?: string }) => {
          const r = normalizeScaleValue(a.response);
          if (r !== null) ans[a.questionId] = r;
          if (a.followUpText) followUps[a.questionId] = a.followUpText;
        });
        setAllQuestions(qs);
        setSectionOrder(data.sectionOrder || DEFAULT_SECTION_ORDER);
        setSentimentQuestions(data.sentimentQuestions || null);
        setStandardizedQuestions(data.standardizedQuestions || {});

        const order = data.sectionOrder || DEFAULT_SECTION_ORDER;
        const stdAnswers = (data.standardizedAnswers || {}) as Record<string, Record<string, number>>;
        const stdQuestions = (data.standardizedQuestions || {}) as Record<
          string,
          { id: string; questionText: string; scale: string[]; min: number; max: number }[]
        >;

        let draftParsed: DraftPayload | null = null;
        try {
          const draftRaw = responseId ? localStorage.getItem(`ss:qq-draft:${responseId}`) : null;
          if (draftRaw) draftParsed = JSON.parse(draftRaw) as DraftPayload;
        } catch {
          /* ignore corrupt draft */
        }

        const mergedAns = {
          ...ans,
          ...(draftParsed?.answeredMap && typeof draftParsed.answeredMap === 'object'
            ? normalizeAnsweredMap(draftParsed.answeredMap as Record<string, unknown>)
            : {}),
        };
        const mergedFollowUps = {
          ...followUps,
          ...(draftParsed?.followUpMap && typeof draftParsed.followUpMap === 'object' ? draftParsed.followUpMap : {}),
        };
        const mergedSentiment = {
          ...(draftParsed?.sentimentMap && typeof draftParsed.sentimentMap === 'object'
            ? normalizeSentimentMap(draftParsed.sentimentMap as Record<string, unknown>)
            : {}),
        };
        let mergedStd = normalizeStandardizedMap(stdAnswers as Record<string, Record<string, unknown>>);
        if (draftParsed?.standardizedMap && typeof draftParsed.standardizedMap === 'object') {
          const draftStd = normalizeStandardizedMap(draftParsed.standardizedMap as Record<string, Record<string, unknown>>);
          for (const [aid, inner] of Object.entries(draftStd)) {
            mergedStd = { ...mergedStd, [aid]: { ...(mergedStd[aid] || {}), ...inner } };
          }
        }

        setAnsweredMap(mergedAns);
        setFollowUpMap(mergedFollowUps);
        setSentimentMap(mergedSentiment);
        setStandardizedMap(mergedStd);

        if (draftParsed?.flaggedForReview && Array.isArray(draftParsed.flaggedForReview)) {
          const flags: ResumeHint[] = [];
          for (const raw of draftParsed.flaggedForReview) {
            const fh = parseResumeHint(raw);
            if (fh) flags.push(fh);
          }
          setFlaggedForReview(flags);
        }

        const hint = parseResumeHint(draftParsed?.resumeHint);
        const draftResume = hint
          ? applyResumeHint(
              hint,
              order,
              qs,
              data.sentimentQuestions,
              stdQuestions as Record<string, StandardizedQuestion[]>,
              mergedAns,
              mergedFollowUps,
              mergedSentiment,
              mergedStd
            )
          : null;

        if (draftResume) {
          setCurrentSectionIndex(draftResume.sectionIndex);
          if (draftResume.sensoryIndex !== undefined) {
            setCurrentIndex(draftResume.sensoryIndex);
            setSentimentIndex(0);
            setStandardizedQuestionIdx(0);
            setResponse(draftResume.response);
            setFollowUpText(draftResume.followUpText);
          } else if (draftResume.sentimentIndex !== undefined) {
            setCurrentIndex(0);
            setSentimentIndex(draftResume.sentimentIndex);
            setStandardizedQuestionIdx(0);
            setResponse(draftResume.response);
            setFollowUpText('');
          } else if (draftResume.standardizedIdx !== undefined) {
            setCurrentIndex(0);
            setSentimentIndex(0);
            setStandardizedQuestionIdx(draftResume.standardizedIdx);
            setResponse(draftResume.response);
            setFollowUpText('');
          }
        } else {
          const mood = data.sentimentQuestions || [];
          for (let i = 0; i < order.length; i++) {
            const sec = order[i];
            if (sec === 'sensory' && qs.length > 0) {
              setCurrentSectionIndex(i);
              setCurrentIndex(0);
              setSentimentIndex(0);
              setStandardizedQuestionIdx(0);
              setResponse(mergedAns[qs[0].id] ?? null);
              setFollowUpText(shouldUseTextAnswer(qs[0]) ? (mergedFollowUps[qs[0].id] ?? '') : '');
              break;
            }
            if (sec === 'sentiment' && mood.length > 0 && qs.length === 0) {
              setCurrentSectionIndex(i);
              setCurrentIndex(0);
              setSentimentIndex(0);
              setStandardizedQuestionIdx(0);
              setResponse(mergedSentiment[mood[0].id] ?? null);
              setFollowUpText('');
              break;
            }
            if (STANDARDIZED_IDS.includes(sec as typeof STANDARDIZED_IDS[number])) {
              const qsList = stdQuestions[sec] || [];
              const ansMap = mergedStd[sec] || {};
              const firstUnanswered = qsList.findIndex((q) => ansMap[q.id] === undefined);
              if (qsList.length > 0) {
                setCurrentSectionIndex(i);
                setCurrentIndex(0);
                setSentimentIndex(0);
                const qIdx = firstUnanswered >= 0 ? firstUnanswered : qsList.length - 1;
                setStandardizedQuestionIdx(qIdx);
                const currentQ = qsList[qIdx];
                setResponse(currentQ ? (ansMap[currentQ.id] ?? null) : null);
                setFollowUpText('');
                break;
              }
            }
          }
        }
      })
      .catch((err) => {
        setError(err.message || 'Failed to load questionnaire');
      })
      .finally(() => setLoading(false));
  }, [responseId, navigate]);

  useEffect(() => {
    if (loading) return;
    const labels: string[] = [];
    const sec = sectionOrder[currentSectionIndex];
    if (sec === 'sensory') labels.push(t('questionnaire.sectionSensory'));
    else if (sec === 'sentiment') labels.push(t('questionnaire.sectionMood'));
    else if (sec && STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number])) {
      labels.push(ASSESSMENT_TYPES[sec as keyof typeof ASSESSMENT_TYPES]?.label || sec);
    }
    const pos = `${currentSectionIndex + 1} / ${sectionOrder.length}`;
    if (labels.length) setSectionAnnounce(`${labels[0]}, ${t('questionnaire.sectionProgress', { pos })}`);
  }, [loading, currentSectionIndex, sectionOrder, t]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const buildDraftPayload = useCallback((): string => {
    if (!responseId) return '{}';
    const sec = sectionOrder[currentSectionIndex];
    let resumeHint: ResumeHint | undefined;
    if (sec === 'sensory' && allQuestions[currentIndex]) {
      resumeHint = { phase: 'sensory', questionId: allQuestions[currentIndex].id };
    } else if (sec === 'sentiment' && sentimentQuestions?.[sentimentIndex]) {
      resumeHint = { phase: 'sentiment', questionId: sentimentQuestions[sentimentIndex].id };
    } else if (
      sec &&
      STANDARDIZED_IDS.includes(sec as (typeof STANDARDIZED_IDS)[number]) &&
      standardizedQuestions[sec]?.[standardizedQuestionIdx]
    ) {
      const q = standardizedQuestions[sec][standardizedQuestionIdx];
      resumeHint = { phase: 'standardized', assessmentId: sec, questionId: q.id };
    }
    return JSON.stringify({
      standardizedMap,
      sentimentMap,
      answeredMap,
      followUpMap,
      resumeHint,
      flaggedForReview,
      ts: Date.now(),
    });
  }, [
    responseId,
    sectionOrder,
    currentSectionIndex,
    allQuestions,
    currentIndex,
    sentimentQuestions,
    sentimentIndex,
    standardizedQuestions,
    standardizedQuestionIdx,
    standardizedMap,
    sentimentMap,
    answeredMap,
    followUpMap,
    flaggedForReview,
  ]);

  const flushDraftNow = useCallback(() => {
    if (!responseId || loading || completed) return;
    try {
      localStorage.setItem(`ss:qq-draft:${responseId}`, buildDraftPayload());
    } catch {
      /* quota */
    }
  }, [responseId, loading, completed, buildDraftPayload]);

  useEffect(() => {
    if (!responseId || loading || completed) return;
    const tmr = window.setTimeout(() => {
      try {
        localStorage.setItem(`ss:qq-draft:${responseId}`, buildDraftPayload());
      } catch {
        /* quota */
      }
    }, 900);
    return () => window.clearTimeout(tmr);
  }, [responseId, loading, completed, buildDraftPayload]);

  useEffect(() => {
    if (currentSection !== 'sensory') return;
    const q = allQuestions[currentIndex];
    if (!q || !shouldUseTextAnswer(q)) return;
    setFollowUpMap((prev) => (prev[q.id] === followUpText ? prev : { ...prev, [q.id]: followUpText }));
  }, [currentSection, allQuestions, currentIndex, followUpText]);

  const goToResumeHint = useCallback(
    (hint: ResumeHint) => {
      const merged = applyResumeHint(
        hint,
        sectionOrder,
        allQuestions,
        sentimentQuestions,
        standardizedQuestions,
        answeredMap,
        followUpMap,
        sentimentMap,
        standardizedMap
      );
      if (!merged) return;
      setCurrentSectionIndex(merged.sectionIndex);
      if (merged.sensoryIndex !== undefined) {
        setCurrentIndex(merged.sensoryIndex);
        setSentimentIndex(0);
        setStandardizedQuestionIdx(0);
        setResponse(merged.response);
        setFollowUpText(merged.followUpText);
      } else if (merged.sentimentIndex !== undefined) {
        setCurrentIndex(0);
        setSentimentIndex(merged.sentimentIndex);
        setStandardizedQuestionIdx(0);
        setResponse(merged.response);
        setFollowUpText('');
      } else if (merged.standardizedIdx !== undefined) {
        setCurrentIndex(0);
        setSentimentIndex(0);
        setStandardizedQuestionIdx(merged.standardizedIdx);
        setResponse(merged.response);
        setFollowUpText('');
      }
    },
    [
      sectionOrder,
      allQuestions,
      sentimentQuestions,
      standardizedQuestions,
      answeredMap,
      followUpMap,
      sentimentMap,
      standardizedMap,
    ]
  );

  const toggleFlagForReview = (hint: ResumeHint) => {
    const k = resumeHintKey(hint);
    setFlaggedForReview((prev) => {
      const i = prev.findIndex((h) => resumeHintKey(h) === k);
      if (i >= 0) return prev.filter((_, j) => j !== i);
      return [...prev, hint];
    });
  };

  const submitAnswer = async () => {
    if (!responseId || !allQuestions[currentIndex]) return;
    const q = allQuestions[currentIndex];
    const qId = q.id;
    const scaleType = resolveScaleType(q);
    const isFreeText = scaleType === 'FreeText';
    const isYesNo = scaleType === 'YesNo';
    const isSingleChoice = scaleType === 'SingleChoice';
    const isMultiSelect = scaleType === 'MultiSelect';
    const isNumericSlider = scaleType === 'NumericSlider';
    const isRanking = scaleType === 'Ranking';
    const sliderConfig = parseSliderConfig(q.scaleLabels);
    const textAnswer = followUpText.trim();
    const parsedStructured = parseStructuredSelection(followUpText);
    const selectedValues = Array.from(new Set((parsedStructured.selected || []).map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0))).sort((a, b) => a - b);
    const rankingValues = Array.from(new Set((parsedStructured.ranking || []).map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)));
    const hint: ResumeHint = { phase: 'sensory', questionId: qId };
    const isFlaggedHere = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hint));
    const hasAnswer = isFreeText
      ? textAnswer.length > 0
      : isMultiSelect
        ? selectedValues.length > 0
        : isRanking
          ? rankingValues.length > 0
          : isNumericSlider
            ? true
          : response !== null;
    if (!hasAnswer) {
      if (!isFlaggedHere) return;
      setSubmitting(true);
      try {
        if (currentIndex + 1 >= allQuestions.length) {
          advanceToNextSection();
        } else {
          const nextIdx = currentIndex + 1;
          setCurrentIndex(nextIdx);
          const nextQ = allQuestions[nextIdx];
          setResponse(answeredMap[nextQ.id] ?? null);
          setFollowUpText(nextQ && shouldUseTextAnswer(nextQ) ? (followUpMap[nextQ.id] ?? '') : '');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to save answer');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    let numericResponse = isFreeText ? 1 : (response as number);
    let outboundFollowUpText: string | undefined =
      isFreeText ? textAnswer : q.allowFollowUp ? followUpText : undefined;
    if (isYesNo) {
      numericResponse = response === 5 ? 5 : 1;
      outboundFollowUpText = undefined;
    } else if (isSingleChoice) {
      outboundFollowUpText = undefined;
    } else if (isMultiSelect) {
      numericResponse = selectedValues.length;
      outboundFollowUpText = JSON.stringify({ selected: selectedValues });
    } else if (isNumericSlider) {
      numericResponse = response ?? sliderConfig.min;
      outboundFollowUpText = undefined;
    } else if (isRanking) {
      const options = parseStringOptions(q.scaleLabels);
      if (rankingValues.length !== options.length) {
        setError('Please rank all options before continuing');
        return;
      }
      numericResponse = rankingValues[0];
      outboundFollowUpText = JSON.stringify({ ranking: rankingValues });
    }
    setSubmitting(true);
    try {
      await api(`/questionnaire/${responseId}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: qId,
          response: numericResponse,
          followUpText: outboundFollowUpText,
        }),
      });
      setAnsweredMap((m) => ({ ...m, [qId]: numericResponse }));
      if (isFreeText || q.allowFollowUp || isMultiSelect || isRanking) {
        setFollowUpMap((m) => ({
          ...m,
          [qId]:
            isMultiSelect
              ? JSON.stringify({ selected: selectedValues })
              : isRanking
                ? JSON.stringify({ ranking: rankingValues })
                : isFreeText
                  ? textAnswer
                  : followUpText,
        }));
      }
      if (currentIndex + 1 >= allQuestions.length) {
        advanceToNextSection();
      } else {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(() => nextIdx);
        setResponse(null);
        const nextQ = allQuestions[nextIdx];
        setFollowUpText(nextQ && shouldUseTextAnswer(nextQ) ? (followUpMap[nextQ.id] ?? '') : '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save answer');
    } finally {
      setSubmitting(false);
    }
  };

  const submitSentiment = async () => {
    if (!responseId || !sentimentQuestions || !sentimentQuestions[sentimentIndex]) return;
    const sq = sentimentQuestions[sentimentIndex];
    const hint: ResumeHint = { phase: 'sentiment', questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hint));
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
      } catch (err: any) {
        setError(err.message || 'Failed to save');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const updatedMap = { ...sentimentMap, [sq.id]: response };
    setSentimentMap(updatedMap);
    setSubmitting(true);
    try {
      if (sentimentIndex + 1 >= sentimentQuestions.length) {
        advanceToNextSection(updatedMap);
      } else {
        const nextIdx = sentimentIndex + 1;
        setSentimentIndex(nextIdx);
        const nextSq = sentimentQuestions[nextIdx];
        setResponse(updatedMap[nextSq.id] ?? null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  async function submitStandardizedInner() {
    if (!responseId || !currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
    const hint: ResumeHint = { phase: 'standardized', assessmentId: aid, questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hint));
    if (response === null) {
      if (!isFlaggedHere) return;
      setSubmitting(true);
      try {
        const isLastQuestion = standardizedQuestionIdx + 1 >= qs.length;
        if (isLastQuestion) {
          advanceToNextSection(undefined, standardizedMap);
        } else {
          const nextQ = qs[standardizedQuestionIdx + 1];
          setStandardizedQuestionIdx((i) => i + 1);
          setResponse(standardizedMap[aid]?.[nextQ.id] ?? null);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to save');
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
      await api(`/questionnaire/${responseId}/standardized`, {
        method: 'POST',
        body: JSON.stringify({ assessmentId: aid, responses: updatedMap[aid] }),
      });
      const isLastQuestion = standardizedQuestionIdx + 1 >= qs.length;
      if (isLastQuestion) {
        setStandardizedMap(updatedMap);
        advanceToNextSection(undefined, updatedMap);
      } else {
        const nextQ = qs[standardizedQuestionIdx + 1];
        setStandardizedQuestionIdx((i) => i + 1);
        setResponse(updatedMap[aid]?.[nextQ.id] ?? null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  }

  const submitStandardized = async () => {
    if (!responseId || !currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
    const hint: ResumeHint = { phase: 'standardized', assessmentId: aid, questionId: sq.id };
    const isFlaggedHere = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hint));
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

  const advanceToNextSection = (
    sentimentData?: Record<string, number>,
    standardizedData?: Record<string, Record<string, number>>
  ) => {
    const stdMap = standardizedData ?? standardizedMap;
    let idx = currentSectionIndex + 1;
    while (idx < sectionOrder.length) {
      const sec = sectionOrder[idx];
      if (sec === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0) {
        setCurrentSectionIndex(idx);
        setSentimentIndex(0);
        setResponse(sentimentMap[sentimentQuestions[0].id] ?? null);
        return;
      }
      if (STANDARDIZED_IDS.includes(sec as typeof STANDARDIZED_IDS[number])) {
        const qs = standardizedQuestions[sec] || [];
        if (qs.length > 0) {
          setCurrentSectionIndex(idx);
          setStandardizedQuestionIdx(0);
          setResponse(stdMap[sec]?.[qs[0].id] ?? null);
          return;
        }
      }
      if (sec === 'sensory' && allQuestions.length > 0) {
        setCurrentSectionIndex(idx);
        setCurrentIndex(0);
        setResponse(answeredMap[allQuestions[0].id] ?? null);
        setFollowUpText(shouldUseTextAnswer(allQuestions[0]) ? (followUpMap[allQuestions[0].id] ?? '') : '');
        return;
      }
      idx++;
    }
    pendingCompleteRef.current = { sentiment: sentimentData ?? sentimentMap, standardized: stdMap };
    if (flaggedForReview.length > 0) {
      setFlaggedReviewOpen(true);
    } else {
      setCompletionOpen(true);
    }
  };

  const flushComplete = async (feedback?: { note?: string; confusingSection?: string }) => {
    if (!responseId) return;
    const p = pendingCompleteRef.current;
    if (!p) return;
    setSubmitting(true);
    try {
      const body: {
        sentiment?: Record<string, number>;
        standardized?: Record<string, Record<string, number>>;
        feedback?: { note?: string; confusingSection?: string };
      } = {};
      if (p.sentiment && Object.keys(p.sentiment).length > 0) body.sentiment = p.sentiment;
      if (p.standardized && Object.keys(p.standardized).length > 0) body.standardized = p.standardized;
      if (feedback && (feedback.note || feedback.confusingSection)) body.feedback = feedback;
      const r = await api<{ reportId: string }>(`/questionnaire/${responseId}/complete`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      try {
        localStorage.removeItem(`ss:qq-draft:${responseId}`);
        localStorage.removeItem(`ss:qq-resume-later:${responseId}`);
      } catch {
        /* ignore */
      }
      setCompletionOpen(false);
      pendingCompleteRef.current = null;
      navigate(`/report/${r.reportId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to complete questionnaire');
    } finally {
      setSubmitting(false);
    }
  };

  const feedbackSectionOptions = sectionOrder.map((s) => ({
    value: s,
    label:
      s === 'sensory'
        ? t('questionnaire.sectionSensory')
        : s === 'sentiment'
          ? t('questionnaire.sectionMood')
          : (ASSESSMENT_TYPES[s as keyof typeof ASSESSMENT_TYPES]?.label ?? s),
  }));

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

  const completionModalEl = completionOpen ? (
    <CompletionFeedbackModal
      title={t('questionnaire.feedbackTitle')}
      intro={t('questionnaire.feedbackIntro')}
      noteLabel={t('questionnaire.feedbackNoteLabel')}
      sectionLabel={t('questionnaire.feedbackSectionLabel')}
      sectionPlaceholder={t('questionnaire.feedbackSectionPlaceholder')}
      skipLabel={t('questionnaire.feedbackSkip')}
      submitLabel={t('questionnaire.feedbackSubmit')}
      sections={feedbackSectionOptions}
      onSkip={() => flushComplete()}
      onSubmit={(fb) => flushComplete(fb)}
    />
  ) : null;

  const flaggedReviewModalEl = flaggedReviewOpen ? (
    <FlaggedReviewModal
      title={t('questionnaire.flaggedReviewTitle')}
      intro={t('questionnaire.flaggedReviewIntro', { count: flaggedForReview.length })}
      onReviewFlagged={() => {
        const first = flaggedForReview[0];
        if (first) goToResumeHint(first);
        setFlaggedReviewOpen(false);
      }}
      onContinueFinish={() => {
        setFlaggedReviewOpen(false);
        setCompletionOpen(true);
      }}
      onClearAndFinish={() => {
        setFlaggedForReview([]);
        setFlaggedReviewOpen(false);
        setCompletionOpen(true);
      }}
      reviewLabel={t('questionnaire.flaggedReviewReview')}
      continueLabel={t('questionnaire.flaggedReviewContinue')}
      clearLabel={t('questionnaire.flaggedReviewClear')}
    />
  ) : null;

  if (loading && !error) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>{t('questionnaire.loading')}</div>
      </div>
    );
  }

  if (error && !allQuestions.length) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <p style={{ color: 'var(--error)' }}>{error}</p>
          <button type="button" onClick={() => navigate('/dashboard')} className={styles.secondary}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h2>Already Completed</h2>
          <p>You have already completed this questionnaire. View your report in the dashboard.</p>
          <button onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
        </div>
      </div>
    );
  }

  if (allQuestions.length === 0 && currentSection === 'sensory') {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h2>No Questions</h2>
          <p>There are no questions to answer. Please contact support.</p>
        </div>
      </div>
    );
  }

  const inSentimentPhase = currentSection === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0;
  const inStandardizedPhase = isStandardizedSection;
  const sq = inSentimentPhase ? sentimentQuestions[sentimentIndex] : null;
  let currentStep = 1;
  let stepsBefore = 0;
  for (let i = 0; i < currentSectionIndex; i++) {
    const s = sectionOrder[i];
    if (s === 'sensory') stepsBefore += allQuestions.length;
    else if (s === 'sentiment') stepsBefore += sentimentQuestions?.length ?? 0;
    else if (STANDARDIZED_IDS.includes(s as typeof STANDARDIZED_IDS[number])) stepsBefore += standardizedQuestions[s]?.length ?? 0;
  }
  if (currentSection === 'sensory') currentStep = stepsBefore + currentIndex + 1;
  else if (inSentimentPhase) currentStep = stepsBefore + sentimentIndex + 1;
  else if (inStandardizedPhase) currentStep = stepsBefore + standardizedQuestionIdx + 1;

  const activeSectionsCount = sectionOrder.filter((s) => {
    if (s === 'sensory') return allQuestions.length > 0;
    if (s === 'sentiment') return (sentimentQuestions?.length ?? 0) > 0;
    if (STANDARDIZED_IDS.includes(s as (typeof STANDARDIZED_IDS)[number])) return (standardizedQuestions[s]?.length ?? 0) > 0;
    return false;
  }).length;

  if (inStandardizedPhase && currentSection) {
    const aid = currentSection;
    const stdQs = standardizedQuestions[aid] || [];
    const stdQ = stdQs[standardizedQuestionIdx];
    const label = ASSESSMENT_TYPES[aid as keyof typeof ASSESSMENT_TYPES]?.label || aid;
    const meta = ASSESSMENT_TYPES[aid as keyof typeof ASSESSMENT_TYPES];
    if (stdQ) {
      const options = Array.from({ length: stdQ.max - stdQ.min + 1 }, (_, i) => stdQ.min + i);
      const itemHint = hintForStandardizedItem(stdQ.id);
      const hintStd: ResumeHint = { phase: 'standardized', assessmentId: aid, questionId: stdQ.id };
      const isFlaggedStd = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hintStd));
      return (
        <>
          {riskModalEl}
          {completionModalEl}
          {flaggedReviewModalEl}
          <div className={styles.page} role="main">
            <nav className={`${styles.topBar} ${styles.topBarSingle}`} aria-label={t('questionnaire.leaveNav')}>
              <button
                type="button"
                className={styles.topBarButton}
                onClick={() => {
                  flushDraftNow();
                  navigate('/dashboard');
                }}
              >
                {t('questionnaire.backToDashboard')}
              </button>
            </nav>
            <div className={styles.srLive} aria-live="polite">
              {sectionAnnounce}
            </div>
            {!online ? (
              <div className={styles.offlineBanner} role="status">
                {t('questionnaire.offlineBanner')}
              </div>
            ) : null}
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              />
            </div>
            <p className={styles.progressText}>
              {t('questionnaire.sectionXofY', {
                current: currentSectionIndex + 1,
                total: Math.max(activeSectionsCount, 1),
              })}{' '}
              · {label} — {t('questionnaire.questionXofY', { current: standardizedQuestionIdx + 1, total: stdQs.length })} ·{' '}
              {t('questionnaire.stepXofY', { current: currentStep, total: totalSteps })}
            </p>
            <div className={styles.card}>
              {standardizedQuestionIdx === 0 && meta ? (
                <div className={styles.sectionIntro}>
                  <p className={styles.sectionIntroText}>{meta.description}</p>
                  <p className={styles.estimatedMinutes}>
                    {t('questionnaire.estimatedMinutes', { count: meta.estimatedMinutes })}
                  </p>
                </div>
              ) : null}
              <div className={styles.sectionHeader}>
                <span className={styles.sectionLabel}>{label}</span>
              </div>
              <h2 className={styles.question} id="current-q">
                {stdQ.questionText}
              </h2>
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
                onClick={() => toggleFlagForReview(hintStd)}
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
                      } else {
                        const prevSection = sectionOrder[currentSectionIndex - 1];
                        setCurrentSectionIndex((i) => i - 1);
                        if (prevSection === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0) {
                          setSentimentIndex(sentimentQuestions.length - 1);
                          setResponse(sentimentMap[sentimentQuestions[sentimentQuestions.length - 1].id] ?? null);
                        } else if (prevSection === 'sensory' && allQuestions.length > 0) {
                          setCurrentIndex(allQuestions.length - 1);
                          const prevQ = allQuestions[allQuestions.length - 1];
                          setResponse(answeredMap[prevQ.id] ?? null);
                          setFollowUpText(shouldUseTextAnswer(prevQ) ? (followUpMap[prevQ.id] ?? '') : '');
                        } else if (STANDARDIZED_IDS.includes(prevSection as typeof STANDARDIZED_IDS[number])) {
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
                  onClick={submitStandardized}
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

  if (inSentimentPhase && sq) {
    const sentimentOptions = Array.from({ length: sq.max - sq.min + 1 }, (_, i) => sq.min + i);
    const hintSent: ResumeHint = { phase: 'sentiment', questionId: sq.id };
    const isFlaggedSent = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hintSent));
    return (
      <>
        {riskModalEl}
        {completionModalEl}
        {flaggedReviewModalEl}
        <div className={styles.page} role="main">
          <nav className={`${styles.topBar} ${styles.topBarSingle}`} aria-label={t('questionnaire.leaveNav')}>
            <button
              type="button"
              className={styles.topBarButton}
              onClick={() => {
                flushDraftNow();
                navigate('/dashboard');
              }}
            >
              {t('questionnaire.backToDashboard')}
            </button>
          </nav>
          <div className={styles.srLive} aria-live="polite">
            {sectionAnnounce}
          </div>
          {!online ? (
            <div className={styles.offlineBanner} role="status">
              {t('questionnaire.offlineBanner')}
            </div>
          ) : null}
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
          <p className={styles.progressText}>
            {t('questionnaire.sectionXofY', {
              current: currentSectionIndex + 1,
              total: Math.max(activeSectionsCount, 1),
            })}{' '}
            · {t('questionnaire.moodXofY', { current: sentimentIndex + 1, total: sentimentQuestions.length })} ·{' '}
            {t('questionnaire.stepXofY', { current: currentStep, total: totalSteps })}
          </p>
        <div className={styles.card}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Mood Assessment</span>
          </div>
          <h2 className={styles.question}>{sq.questionText}</h2>
          <p className={styles.helpText}>This helps us understand your emotional state. Your responses are confidential.</p>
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
                <span className={styles.optionLabel}>{sq.scale[n - sq.min]}</span>
              </label>
            ))}
          </div>
          <div className={styles.questionCardTools}>
            <button
              type="button"
              className={isFlaggedSent ? `${styles.flagToggle} ${styles.flagToggleActive}` : styles.flagToggle}
              aria-pressed={isFlaggedSent}
              onClick={() => toggleFlagForReview(hintSent)}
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
                      const prevIdx = sentimentIndex - 1;
                      setSentimentIndex(prevIdx);
                      const prevSq = sentimentQuestions![prevIdx];
                      setResponse(sentimentMap[prevSq.id] ?? null);
                    } else {
                      const prevSection = sectionOrder[currentSectionIndex - 1];
                      setCurrentSectionIndex((i) => i - 1);
                      if (prevSection === 'sensory' && allQuestions.length > 0) {
                        setCurrentIndex(allQuestions.length - 1);
                        const prevQ = allQuestions[allQuestions.length - 1];
                        setResponse(answeredMap[prevQ.id] ?? null);
                        setFollowUpText(shouldUseTextAnswer(prevQ) ? (followUpMap[prevQ.id] ?? '') : '');
                      } else if (STANDARDIZED_IDS.includes(prevSection as typeof STANDARDIZED_IDS[number])) {
                        const prevQs = standardizedQuestions[prevSection] || [];
                        setStandardizedQuestionIdx(prevQs.length - 1);
                        const prevQ = prevQs[prevQs.length - 1];
                        setResponse(prevQ ? (standardizedMap[prevSection]?.[prevQ.id] ?? null) : null);
                        setFollowUpText('');
                      }
                    }
                  }}
                  className={styles.secondary}
                >
                  {t('questionnaire.back')}
                </button>
              ) : null}
              <button
                onClick={submitSentiment}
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

  const q = allQuestions[currentIndex];
  const scaleType = resolveScaleType(q);
  const isFreeText = scaleType === 'FreeText';
  const isImageChoice = scaleType === 'ImageChoice';
  const isYesNo = scaleType === 'YesNo';
  const isSingleChoice = scaleType === 'SingleChoice';
  const isMultiSelect = scaleType === 'MultiSelect';
  const isNumericSlider = scaleType === 'NumericSlider';
  const isRanking = scaleType === 'Ranking';
  const hintSensory: ResumeHint = { phase: 'sensory', questionId: q.id };
  const isFlaggedSensory = flaggedForReview.some((h) => resumeHintKey(h) === resumeHintKey(hintSensory));
  const prevQ = currentIndex > 0 ? allQuestions[currentIndex - 1] : null;
  const isNewCategory = !prevQ || prevQ.category !== q.category;
  const categoryLabel = sensoryCategoryDisplayLabel(t, q.category);
  const scaleLabels =
    SENSORY_SCALE_PRESET_LABELS[q.scalePreset || 'LIKERT'] ?? SENSORY_SCALE_PRESET_LABELS.LIKERT;
  const imageOptions = parseImageChoiceOptions(q.scaleLabels);
  const textOptions = parseStringOptions(q.scaleLabels);
  const slider = parseSliderConfig(q.scaleLabels);
  const parsedStructured = parseStructuredSelection(followUpText);
  const multiSelected = Array.from(new Set((parsedStructured.selected || []).map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0))).sort((a, b) => a - b);
  const rankingOrder = Array.from(new Set((parsedStructured.ranking || []).map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)));
  const options = q.allowNotApplicable ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  return (
    <>
      {riskModalEl}
      {completionModalEl}
      {flaggedReviewModalEl}
      <div className={styles.page} role="main">
        <nav className={`${styles.topBar} ${styles.topBarSingle}`} aria-label={t('questionnaire.leaveNav')}>
          <button
            type="button"
            className={styles.topBarButton}
            onClick={() => {
              flushDraftNow();
              navigate('/dashboard');
            }}
          >
            {t('questionnaire.backToDashboard')}
          </button>
        </nav>
        <div className={styles.srLive} aria-live="polite">
          {sectionAnnounce}
        </div>
        {!online ? (
          <div className={styles.offlineBanner} role="status">
            {t('questionnaire.offlineBanner')}
          </div>
        ) : null}
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
        <p className={styles.progressText}>
          {t('questionnaire.sectionXofY', {
            current: currentSectionIndex + 1,
            total: Math.max(activeSectionsCount, 1),
          })}{' '}
          · {t('questionnaire.sensoryProgress', { current: currentIndex + 1, total: allQuestions.length })} ·{' '}
          {t('questionnaire.stepXofY', { current: currentStep, total: totalSteps })}
        </p>

        <div className={styles.card}>
        {error && (
          <div className={styles.errorBanner}>
            {error}
            <button type="button" onClick={() => setError(null)} className={styles.errorDismiss}>×</button>
          </div>
        )}
        {isNewCategory && (
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>{categoryLabel}</span>
          </div>
        )}
        <h2 className={styles.question}>{q.questionText}</h2>
        {q.helpText && <p className={styles.helpText}>{q.helpText}</p>}
        <p className={styles.category}>{categoryLabel}</p>

        {isFreeText ? (
          <div className={styles.followUp}>
            <label htmlFor="followUp">Write your answer</label>
            <textarea
              id="followUp"
              rows={3}
              placeholder="Type your response here..."
              value={followUpText}
              onChange={(e) => {
                const v = e.target.value;
                setFollowUpText(v);
                setFollowUpMap((m) => ({ ...m, [q.id]: v }));
              }}
              className={styles.followUpInput}
            />
          </div>
        ) : isImageChoice ? (
          <div className={styles.imageChoiceGrid}>
            {imageOptions.length === 0 ? (
              <p className={styles.helpText}>This picture question is missing options. Please contact your clinician.</p>
            ) : null}
            {imageOptions.map((opt, idx) => {
              const n = idx + 1;
              const resolvedSrc = resolveApiAssetUrl(opt.imageUrl) ?? opt.imageUrl;
              return (
                <div key={`${opt.label}-${idx}`} className={styles.imageChoiceOption}>
                  <label className={styles.imageChoiceSelectRow}>
                    <input
                      type="radio"
                      name="response"
                      value={n}
                      checked={scaleOptionChecked(response, n)}
                      onChange={() => setResponse(n)}
                    />
                    <span className={styles.imageChoiceLabel}>{opt.label}</span>
                  </label>
                  {resolvedSrc ? (
                    <button
                      type="button"
                      className={styles.imageChoiceImageBtn}
                      onClick={() => setExpandedImage({ src: resolvedSrc, alt: opt.label })}
                    >
                      <img
                        src={resolvedSrc}
                        alt={opt.label}
                        className={styles.imageChoiceThumb}
                        loading="lazy"
                      />
                      <span className={styles.imageChoiceZoomHint}>Tap image to enlarge</span>
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : isYesNo ? (
          <div className={styles.scale}>
            {[
              { label: 'No', value: 1 },
              { label: 'Yes', value: 5 },
            ].map((opt) => (
              <label key={opt.label} className={styles.option}>
                <input
                  type="radio"
                  name="response"
                  value={opt.value}
                  checked={scaleOptionChecked(response, opt.value)}
                  onChange={() => setResponse(opt.value)}
                />
                <span className={styles.optionNum}>{opt.value}</span>
                <span className={styles.optionLabel}>{opt.label}</span>
              </label>
            ))}
          </div>
        ) : isSingleChoice ? (
          <div className={styles.scale}>
            {(textOptions.length ? textOptions : ['Option 1', 'Option 2']).map((label, idx) => {
              const v = idx + 1;
              return (
                <label key={`${label}-${v}`} className={styles.option}>
                  <input
                    type="radio"
                    name="response"
                    value={v}
                    checked={scaleOptionChecked(response, v)}
                    onChange={() => setResponse(v)}
                  />
                  <span className={styles.optionNum}>{v}</span>
                  <span className={styles.optionLabel}>{label}</span>
                </label>
              );
            })}
          </div>
        ) : isMultiSelect ? (
          <div className={styles.scale}>
            {(textOptions.length ? textOptions : ['Option 1', 'Option 2']).map((label, idx) => {
              const v = idx + 1;
              const checked = multiSelected.includes(v);
              return (
                <label key={`${label}-${v}`} className={styles.option}>
                  <input
                    type="checkbox"
                    name={`response-${v}`}
                    value={v}
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? multiSelected.filter((n) => n !== v)
                        : [...multiSelected, v].sort((a, b) => a - b);
                      setFollowUpText(JSON.stringify({ selected: next }));
                    }}
                  />
                  <span className={styles.optionNum}>{v}</span>
                  <span className={styles.optionLabel}>{label}</span>
                </label>
              );
            })}
          </div>
        ) : isNumericSlider ? (
          <div className={styles.followUp}>
            <label htmlFor="numericSlider">
              Select a value: <strong>{response ?? slider.min}</strong>
            </label>
            <input
              id="numericSlider"
              type="range"
              min={slider.min}
              max={slider.max}
              step={slider.step}
              value={response ?? slider.min}
              onChange={(e) => setResponse(Number(e.target.value))}
              className={styles.followUpInput}
            />
            <p className={styles.helpText}>
              <strong>{slider.min}</strong> {slider.minLabel || ''} - <strong>{slider.max}</strong> {slider.maxLabel || ''}
            </p>
          </div>
        ) : isRanking ? (
          <div className={styles.scale}>
            {(textOptions.length ? textOptions : ['Option 1', 'Option 2', 'Option 3']).map((label, idx) => {
              const id = idx + 1;
              const currentRank = rankingOrder.indexOf(id);
              return (
                <div key={`${label}-${id}`} className={styles.option}>
                  <span className={styles.optionNum}>{currentRank >= 0 ? currentRank + 1 : '-'}</span>
                  <span className={styles.optionLabel}>{label}</span>
                  <div className={styles.imageOptionActions}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => {
                        if (rankingOrder.includes(id)) return;
                        setFollowUpText(JSON.stringify({ ranking: [...rankingOrder, id] }));
                      }}
                    >
                      Rank next
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      onClick={() => {
                        if (!rankingOrder.includes(id)) return;
                        setFollowUpText(JSON.stringify({ ranking: rankingOrder.filter((v) => v !== id) }));
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
            {rankingOrder.length > 0 ? (
              <button
                type="button"
                className={styles.smallBtn}
                onClick={() => setFollowUpText('')}
              >
                Clear ranking
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className={styles.scale}>
              {options.map((n) => (
                <label key={n} className={styles.option}>
                  <input
                    type="radio"
                    name="response"
                    value={n}
                    checked={scaleOptionChecked(response, n)}
                    onChange={() => setResponse(n)}
                  />
                  <span className={styles.optionNum}>{n}</span>
                  <span className={styles.optionLabel}>
                    {n === 6 ? 'Not applicable' : scaleLabels[n - 1]}
                  </span>
                </label>
              ))}
            </div>

            {q.allowFollowUp && (
              <div className={styles.followUp}>
                <label htmlFor="followUp">Optional: Add any additional context or examples</label>
                <textarea
                  id="followUp"
                  rows={3}
                  placeholder="e.g. In crowded spaces I often feel..."
                  value={followUpText}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFollowUpText(v);
                    setFollowUpMap((m) => ({ ...m, [q.id]: v }));
                  }}
                  className={styles.followUpInput}
                />
              </div>
            )}
          </>
        )}

        <div className={styles.questionCardTools}>
          <button
            type="button"
            className={isFlaggedSensory ? `${styles.flagToggle} ${styles.flagToggleActive}` : styles.flagToggle}
            aria-pressed={isFlaggedSensory}
            onClick={() => toggleFlagForReview(hintSensory)}
          >
            <FlagIcon filled={isFlaggedSensory} className={styles.flagToggleIcon} />
            {isFlaggedSensory ? t('questionnaire.flaggedForReview') : t('questionnaire.flagForReview')}
          </button>
        </div>

        <div className={`${styles.actions} ${styles.actionsSticky}`}>
          <div className={styles.actionsNav}>
            {currentIndex > 0 || currentSectionIndex > 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (currentIndex > 0) {
                    const prevQ = allQuestions[currentIndex - 1];
                    setCurrentIndex((i) => i - 1);
                    setResponse(answeredMap[prevQ.id] ?? null);
                    setFollowUpText(shouldUseTextAnswer(prevQ) ? (followUpMap[prevQ.id] ?? '') : '');
                  } else {
                    const prevSection = sectionOrder[currentSectionIndex - 1];
                    setCurrentSectionIndex((i) => i - 1);
                    if (prevSection === 'sentiment' && sentimentQuestions && sentimentQuestions.length > 0) {
                      setSentimentIndex(sentimentQuestions.length - 1);
                      setResponse(sentimentMap[sentimentQuestions[sentimentQuestions.length - 1].id] ?? null);
                      setFollowUpText('');
                    } else if (STANDARDIZED_IDS.includes(prevSection as typeof STANDARDIZED_IDS[number])) {
                      const prevQs = standardizedQuestions[prevSection] || [];
                      setStandardizedQuestionIdx(prevQs.length - 1);
                      const prevStdQ = prevQs[prevQs.length - 1];
                      setResponse(prevStdQ ? (standardizedMap[prevSection]?.[prevStdQ.id] ?? null) : null);
                      setFollowUpText('');
                    }
                  }
                }}
                className={styles.secondary}
              >
                {t('questionnaire.back')}
              </button>
            ) : null}
            <button
              onClick={submitAnswer}
              disabled={((isFreeText
                ? followUpText.trim().length === 0
                : isMultiSelect
                  ? multiSelected.length === 0
                  : isRanking
                    ? rankingOrder.length === 0
                    : isNumericSlider
                      ? false
                    : response === null) && !isFlaggedSensory) || submitting}
              className={styles.primary}
            >
              {submitting
                ? t('questionnaire.saving')
                : currentIndex + 1 >= allQuestions.length
                  ? t('questionnaire.complete')
                  : t('questionnaire.next')}
            </button>
          </div>
        </div>
        {expandedImage ? (
          <div
            className={styles.imageLightboxBackdrop}
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged questionnaire image"
            onClick={() => setExpandedImage(null)}
          >
            <div className={styles.imageLightboxContent} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className={styles.imageLightboxClose}
                onClick={() => setExpandedImage(null)}
                aria-label="Close enlarged image"
              >
                ×
              </button>
              <img src={expandedImage.src} alt={expandedImage.alt} className={styles.imageLightboxImage} />
            </div>
          </div>
        ) : null}
        </div>
      </div>
    </>
  );
}
