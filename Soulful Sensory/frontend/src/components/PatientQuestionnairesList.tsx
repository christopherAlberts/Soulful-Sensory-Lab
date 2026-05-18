import { Link } from 'react-router-dom';
import type { TFunction } from 'i18next';
import styles from './PatientQuestionnairesList.module.css';

export interface PatientQuestionnaireItem {
  accessCodeId: string;
  code: string;
  assessments: string[];
  assignedAt: string;
  status: 'pending' | 'in_progress' | 'completed';
  completedSessionCount: number;
  totalSessionsStarted: number;
  sessions: Array<{
    questionnaireResponseId: string;
    startedAt: string;
    completedAt: string | null;
    reportId: string | null;
    reportCreatedAt: string | null;
  }>;
}

function formatWhen(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(t: TFunction, status: PatientQuestionnaireItem['status']) {
  const map = {
    pending: 'dashboard.qnPatientPending',
    in_progress: 'dashboard.qnPatientInProgress',
    completed: 'dashboard.qnPatientCompleted',
  } as const;
  return t(map[status]);
}

export function PatientQuestionnairesList({
  items,
  t,
  onStartQuestionnaire,
  startingAccessCodeId,
}: {
  items: PatientQuestionnaireItem[];
  t: TFunction;
  onStartQuestionnaire: (accessCodeId: string) => void;
  startingAccessCodeId: string | null;
}) {
  if (items.length === 0) return null;

  return (
    <ul className={styles.list}>
      {items.map((qn) => {
        const activeSession = qn.sessions.find((s) => s.completedAt == null);
        return (
          <li key={qn.accessCodeId} className={styles.card}>
            <div className={styles.header}>
              <code className={styles.code}>{qn.code}</code>
              <span className={styles.status}>{statusLabel(t, qn.status)}</span>
            </div>
            <p className={styles.meta}>
              <strong>{t('dashboard.qnAssessmentsLabel')}:</strong> {qn.assessments.join(', ') || '—'}
            </p>
            <p className={styles.meta}>
              <strong>{t('dashboard.qnStatusLabel')}:</strong> {statusLabel(t, qn.status)} ·{' '}
              {formatWhen(qn.assignedAt)}
            </p>
            {(qn.status === 'pending' || qn.status === 'completed') && (
              <p className={styles.actions}>
                <button
                  type="button"
                  className={styles.startBtn}
                  disabled={startingAccessCodeId === qn.accessCodeId}
                  onClick={() => onStartQuestionnaire(qn.accessCodeId)}
                >
                  {startingAccessCodeId === qn.accessCodeId
                    ? t('dashboard.qnStarting')
                    : qn.status === 'completed'
                      ? t('dashboard.qnStartAnotherRound')
                      : t('dashboard.qnStartNow')}
                </button>
              </p>
            )}
            {qn.status === 'in_progress' && activeSession && (
              <p className={styles.actions}>
                <Link to={`/questionnaire/${activeSession.questionnaireResponseId}`} className={styles.link}>
                  {t('dashboard.questionnaireResumeContinue')} →
                </Link>
              </p>
            )}
            {qn.sessions.filter((s) => s.reportId).length > 0 && (
              <ul className={styles.reports}>
                {qn.sessions
                  .filter((s) => s.reportId)
                  .map((s) => (
                    <li key={s.questionnaireResponseId}>
                      <Link to={`/report/${s.reportId}`} className={styles.link}>
                        {t('dashboard.viewReport')}
                        {s.reportCreatedAt ? ` · ${formatWhen(s.reportCreatedAt)}` : ''}
                      </Link>
                    </li>
                  ))}
              </ul>
            )}
            {qn.status === 'completed' && <p className={styles.hint}>{t('dashboard.qnAnotherRoundHint')}</p>}
          </li>
        );
      })}
    </ul>
  );
}
