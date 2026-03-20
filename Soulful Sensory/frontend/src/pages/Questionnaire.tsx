import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { ASSESSMENT_TYPES } from '../config/assessments';
import styles from './Questionnaire.module.css';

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
        await advanceToNextSection(updatedMap);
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

  const submitStandardized = async () => {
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
        await advanceToNextSection(undefined, updatedMap);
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
  };

  const advanceToNextSection = async (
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
    await completeQuestionnaire(sentimentData ?? sentimentMap, stdMap);
  };

  const completeQuestionnaire = async (sentiment?: Record<string, number>, standardized?: Record<string, Record<string, number>>) => {
    if (!responseId) return;
    setSubmitting(true);
    try {
      const body: { sentiment?: Record<string, number>; standardized?: Record<string, Record<string, number>> } = {};
      if (sentiment && Object.keys(sentiment).length > 0) body.sentiment = sentiment;
      if (standardized && Object.keys(standardized).length > 0) body.standardized = standardized;
      const r = await api<{ reportId: string }>(`/questionnaire/${responseId}/complete`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      navigate(`/report/${r.reportId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to complete questionnaire');
    } finally {
      setSubmitting(false);
    }
  };


  if (loading && !error) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>Loading questionnaire...</div>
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

  if (inStandardizedPhase && currentSection) {
    const aid = currentSection;
    const stdQs = standardizedQuestions[aid] || [];
    const stdQ = stdQs[standardizedQuestionIdx];
    const label = ASSESSMENT_TYPES[aid as keyof typeof ASSESSMENT_TYPES]?.label || aid;
    if (stdQ) {
      const options = Array.from({ length: stdQ.max - stdQ.min + 1 }, (_, i) => stdQ.min + i);
      return (
        <div className={styles.page}>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
          <p className={styles.progressText}>
            {label} — Question {standardizedQuestionIdx + 1} of {stdQs.length}
          </p>
          <div className={styles.card}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionLabel}>{label}</span>
            </div>
            <h2 className={styles.question}>{stdQ.questionText}</h2>
            <p className={styles.helpText}>Please select the option that best describes how you have felt.</p>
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
            <div className={styles.actions}>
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
                  Back
                </button>
              ) : null}
              <button
                onClick={submitStandardized}
                disabled={response === null || submitting}
                className={styles.primary}
              >
                {submitting ? 'Saving...' : standardizedQuestionIdx + 1 >= stdQs.length ? 'Complete' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      );
    }
  }

  if (inSentimentPhase && sq) {
    const sentimentOptions = Array.from({ length: sq.max - sq.min + 1 }, (_, i) => sq.min + i);
    return (
      <div className={styles.page}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
        <p className={styles.progressText}>
          Mood assessment {sentimentIndex + 1} of {sentimentQuestions.length}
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
          <div className={styles.actions}>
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
                Back
              </button>
            )}
            <button
              onClick={submitSentiment}
              disabled={response === null || submitting}
              className={styles.primary}
            >
              {submitting ? 'Completing...' : sentimentIndex + 1 >= sentimentQuestions.length ? 'Complete' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = allQuestions[currentIndex];
  const prevQ = currentIndex > 0 ? allQuestions[currentIndex - 1] : null;
  const isNewCategory = !prevQ || prevQ.category !== q.category;
  const scaleLabels = SCALE_PRESETS[q.scalePreset || 'LIKERT'] ?? SCALE_PRESETS.LIKERT;
  const options = q.allowNotApplicable ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

  return (
    <div className={styles.page}>
      <div className={styles.progressBar}>
        <div
          className={styles.progressFill}
          style={{ width: `${(currentStep / totalSteps) * 100}%` }}
        />
      </div>
      <p className={styles.progressText}>
        Question {currentStep} of {totalSteps}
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

        <div className={styles.actions}>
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
              Back
            </button>
          )}
          <button
            onClick={submitAnswer}
            disabled={response === null || submitting}
            className={styles.primary}
          >
            {submitting
              ? 'Saving...'
              : currentIndex + 1 >= allQuestions.length
              ? 'Complete'
              : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
