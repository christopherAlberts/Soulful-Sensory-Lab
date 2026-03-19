import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import styles from './Questionnaire.module.css';

const SCALE_PRESETS: Record<string, string[]> = {
  LIKERT: ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'],
  FREQUENCY: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'],
  INTENSITY: ['Not at all', 'Slightly', 'Moderately', 'Quite a bit', 'Extremely'],
};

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
  const [answeredMap, setAnsweredMap] = useState<Record<string, number>>({});
  const [followUpMap, setFollowUpMap] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [response, setResponse] = useState<number | null>(null);
  const [followUpText, setFollowUpText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!responseId) return;
    api<{ completed: boolean; questions: Question[]; answered?: { questionId: string; response: number; followUpText?: string }[] }>(
      `/questionnaire/${responseId}`
    )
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
        if (qs.length > 0 && qs[0].allowFollowUp) {
          setFollowUpText(followUps[qs[0].id] ?? '');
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
        await completeQuestionnaire();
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

  const completeQuestionnaire = async () => {
    if (!responseId) return;
    try {
      const r = await api<{ reportId: string }>(`/questionnaire/${responseId}/complete`, {
        method: 'POST',
      });
      navigate(`/report/${r.reportId}`);
    } catch (err: any) {
      setError(err.message || 'Failed to complete questionnaire');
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

  if (allQuestions.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h2>No Questions</h2>
          <p>There are no questions to answer. Please contact support.</p>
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
          style={{ width: `${((currentIndex + 1) / allQuestions.length) * 100}%` }}
        />
      </div>
      <p className={styles.progressText}>
        Question {currentIndex + 1} of {allQuestions.length}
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
