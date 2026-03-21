import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { ASSESSMENT_TYPES } from '../config/assessments';
import { hintForStandardizedItem } from '../config/questionnaireItemHints';
import { CompletionFeedbackModal, RiskAcknowledgmentModal } from '../components/Questionnaire/QuestionnaireGates';
import styles from './Questionnaire.module.css';

function isHighRiskStandardized(aid: string, qid: string, value: number | null): boolean {
  if (value === null) return false;
  if (aid === 'phq9' && qid === 'phq9_q9' && value > 0) return true;
  if (aid === 'asq' && qid.startsWith('asq_') && value >= 1) return true;
  return false;
}

const SCALE_PRESETS: Record<string, string[]> = {
  LIKERT: ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'],
  FREQUENCY: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'],
  INTENSITY: ['Not at all', 'Slightly', 'Moderately', 'Quite a bit', 'Extremely'],
};

const STANDARDIZED_IDS = ['phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'intero', 'burnout', 'asrs', 'tas20', 'ders16', 'minispin', 'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10', 'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang'] as const;
const DEFAULT_SECTION_ORDER = ['sensory', 'sentiment', 'phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'intero', 'burnout'];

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
  allowNotApplicable?: boolean;
  allowFollowUp?: boolean;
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
  const [sectionAnnounce, setSectionAnnounce] = useState('');
  const [hintOpenId, setHintOpenId] = useState<string | null>(null);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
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
          ans[a.questionId] = a.response;
          if (a.followUpText) followUps[a.questionId] = a.followUpText;
        });
        setAnsweredMap(ans);
        setFollowUpMap(followUps);
        setAllQuestions(qs);
        setSectionOrder(data.sectionOrder || DEFAULT_SECTION_ORDER);
        setSentimentQuestions(data.sentimentQuestions || null);
        setStandardizedQuestions(data.standardizedQuestions || {});
        setStandardizedMap(data.standardizedAnswers || {});
        if (qs.length > 0 && qs[0].allowFollowUp) {
          setFollowUpText(followUps[qs[0].id] ?? '');
        }
        try {
          const draftRaw = responseId ? localStorage.getItem(`ss:qq-draft:${responseId}`) : null;
          if (draftRaw) {
            const d = JSON.parse(draftRaw) as {
              standardizedMap?: Record<string, Record<string, number>>;
              sentimentMap?: Record<string, number>;
              answeredMap?: Record<string, number>;
            };
            if (d.standardizedMap && typeof d.standardizedMap === 'object') {
              setStandardizedMap((m) => {
                const next = { ...m };
                for (const [aid, inner] of Object.entries(d.standardizedMap!)) {
                  next[aid] = { ...next[aid], ...inner };
                }
                return next;
              });
            }
            if (d.sentimentMap && typeof d.sentimentMap === 'object') {
              setSentimentMap((m) => ({ ...m, ...d.sentimentMap }));
            }
            if (d.answeredMap && typeof d.answeredMap === 'object') {
              setAnsweredMap((m) => ({ ...m, ...d.answeredMap }));
            }
          }
        } catch {
          /* ignore corrupt draft */
        }
        // Resume / initial section: find first section with work to do
        const order = data.sectionOrder || DEFAULT_SECTION_ORDER;
        const stdAnswers = (data.standardizedAnswers || {}) as Record<string, Record<string, number>>;
        const stdQuestions = (data.standardizedQuestions || {}) as Record<string, { id: string; questionText: string; scale: string[]; min: number; max: number }[]>;
        for (let i = 0; i < order.length; i++) {
          const sec = order[i];
          if (sec === 'sensory' && qs.length > 0) {
            setCurrentSectionIndex(i);
            setCurrentIndex(0);
            setResponse(ans[qs[0].id] ?? null);
            setFollowUpText(followUps[qs[0].id] ?? '');
            break;
          }
          if (sec === 'sentiment' && (data.sentimentQuestions || []).length > 0 && qs.length === 0) {
            setCurrentSectionIndex(i);
            setSentimentIndex(0);
            setResponse(null);
            break;
          }
          if (STANDARDIZED_IDS.includes(sec as typeof STANDARDIZED_IDS[number])) {
            const qsList = stdQuestions[sec] || [];
            const ansMap = stdAnswers[sec] || {};
            const firstUnanswered = qsList.findIndex((q) => ansMap[q.id] === undefined);
            if (qsList.length > 0) {
              setCurrentSectionIndex(i);
              const qIdx = firstUnanswered >= 0 ? firstUnanswered : qsList.length - 1;
              setStandardizedQuestionIdx(qIdx);
              const currentQ = qsList[qIdx];
              setResponse(currentQ ? (ansMap[currentQ.id] ?? null) : null);
              break;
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
    if (!responseId || loading || completed) return;
    const tmr = window.setTimeout(() => {
      try {
        localStorage.setItem(
          `ss:qq-draft:${responseId}`,
          JSON.stringify({
            standardizedMap,
            sentimentMap,
            answeredMap,
            ts: Date.now(),
          })
        );
      } catch {
        /* quota */
      }
    }, 900);
    return () => window.clearTimeout(tmr);
  }, [responseId, loading, completed, standardizedMap, sentimentMap, answeredMap]);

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

  const submitAnswer = async () => {
    if (response === null || !responseId || !allQuestions[currentIndex]) return;
    const q = allQuestions[currentIndex];
    const qId = q.id;
    setSubmitting(true);
    try {
      await api(`/questionnaire/${responseId}/answer`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: qId,
          response,
          followUpText: q.allowFollowUp ? followUpText : undefined,
        }),
      });
      setAnsweredMap((m) => ({ ...m, [qId]: response }));
      if (q.allowFollowUp) setFollowUpMap((m) => ({ ...m, [qId]: followUpText }));
      if (currentIndex + 1 >= allQuestions.length) {
        advanceToNextSection();
      } else {
        const nextIdx = currentIndex + 1;
        setCurrentIndex(() => nextIdx);
        setResponse(null);
        const nextQ = allQuestions[nextIdx];
        setFollowUpText(nextQ?.allowFollowUp ? (followUpMap[nextQ.id] ?? '') : '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save answer');
    } finally {
      setSubmitting(false);
    }
  };

  const submitSentiment = async () => {
    if (response === null || !responseId || !sentimentQuestions || !sentimentQuestions[sentimentIndex]) return;
    const sq = sentimentQuestions[sentimentIndex];
    const updatedMap = { ...sentimentMap, [sq.id]: response };
    setSentimentMap(updatedMap);
    setSubmitting(true);
    try {
      if (sentimentIndex + 1 >= sentimentQuestions.length) {
        advanceToNextSection(updatedMap);
      } else {
        setSentimentIndex((i) => i + 1);
        const nextSq = sentimentQuestions[sentimentIndex + 1];
        setResponse(updatedMap[nextSq.id] ?? null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  async function submitStandardizedInner() {
    if (response === null || !responseId || !currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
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
    if (response === null || !responseId || !currentSection || !isStandardizedSection) return;
    const aid = currentSection;
    const qs = standardizedQuestions[aid] || [];
    const sq = qs[standardizedQuestionIdx];
    if (!sq) return;
    const riskKey = `${aid}:${sq.id}`;
    if (isHighRiskStandardized(aid, sq.id, response) && !riskAckedRef.current.has(riskKey)) {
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
        setFollowUpText(allQuestions[0].allowFollowUp ? (followUpMap[allQuestions[0].id] ?? '') : '');
        return;
      }
      idx++;
    }
    pendingCompleteRef.current = { sentiment: sentimentData ?? sentimentMap, standardized: stdMap };
    setCompletionOpen(true);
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
      return (
        <>
          {riskModalEl}
          {completionModalEl}
          <div className={styles.page} role="main">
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
                    checked={response === n}
                    onChange={() => setResponse(n)}
                  />
                  <span className={styles.optionNum}>{n}</span>
                  <span className={styles.optionLabel}>{stdQ.scale[n - stdQ.min]}</span>
                </label>
              ))}
            </div>
            <div className={`${styles.actions} ${styles.actionsSticky}`}>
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
                        setFollowUpText(prevQ.allowFollowUp ? (followUpMap[prevQ.id] ?? '') : '');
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
                disabled={response === null || submitting}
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
        </>
      );
    }
  }

  if (inSentimentPhase && sq) {
    const sentimentOptions = Array.from({ length: sq.max - sq.min + 1 }, (_, i) => sq.min + i);
    return (
      <>
        {riskModalEl}
        {completionModalEl}
        <div className={styles.page} role="main">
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
                  checked={response === n}
                  onChange={() => setResponse(n)}
                />
                <span className={styles.optionNum}>{n}</span>
                <span className={styles.optionLabel}>{sq.scale[n - sq.min]}</span>
              </label>
            ))}
          </div>
          <div className={`${styles.actions} ${styles.actionsSticky}`}>
            {sentimentIndex > 0 && (
              <button
                type="button"
                onClick={() => {
                  const prevIdx = sentimentIndex - 1;
                  setSentimentIndex(prevIdx);
                  const prevSq = sentimentQuestions[prevIdx];
                  setResponse(sentimentMap[prevSq.id] ?? null);
                }}
                className={styles.secondary}
              >
                {t('questionnaire.back')}
              </button>
            )}
            <button
              onClick={submitSentiment}
              disabled={response === null || submitting}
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
      </>
    );
  }

  const q = allQuestions[currentIndex];
  const prevQ = currentIndex > 0 ? allQuestions[currentIndex - 1] : null;
  const isNewCategory = !prevQ || prevQ.category !== q.category;
  const scaleLabels = SCALE_PRESETS[q.scalePreset || 'LIKERT'] ?? SCALE_PRESETS.LIKERT;
  const options = q.allowNotApplicable ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  return (
    <>
      {riskModalEl}
      {completionModalEl}
      <div className={styles.page} role="main">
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
            <span className={styles.sectionLabel}>{q.category}</span>
          </div>
        )}
        <h2 className={styles.question}>{q.questionText}</h2>
        {q.helpText && <p className={styles.helpText}>{q.helpText}</p>}
        <p className={styles.category}>{q.category}</p>

        <div className={styles.scale}>
          {options.map((n) => (
            <label key={n} className={styles.option}>
              <input
                type="radio"
                name="response"
                value={n}
                checked={response === n}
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

        <div className={`${styles.actions} ${styles.actionsSticky}`}>
          {currentIndex > 0 && (
            <button
              type="button"
              onClick={() => {
                const prevQ = allQuestions[currentIndex - 1];
                setCurrentIndex((i) => i - 1);
                setResponse(answeredMap[prevQ.id] ?? null);
                setFollowUpText(prevQ.allowFollowUp ? (followUpMap[prevQ.id] ?? '') : '');
              }}
              className={styles.secondary}
            >
              {t('questionnaire.back')}
            </button>
          )}
          <button
            onClick={submitAnswer}
            disabled={response === null || submitting}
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
    </div>
    </>
  );
}
