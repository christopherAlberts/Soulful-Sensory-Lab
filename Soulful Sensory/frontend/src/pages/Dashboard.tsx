import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import { PatientQuestionnairesList, type PatientQuestionnaireItem } from '../components/PatientQuestionnairesList';
import styles from './Dashboard.module.css';

const RESUME_LATER_PREFIX = 'ss:qq-resume-later:';

function scanResumeLaterIds(): string[] {
  const ids: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(RESUME_LATER_PREFIX) && localStorage.getItem(k) === '1') {
        ids.push(k.slice(RESUME_LATER_PREFIX.length));
      }
    }
  } catch {
    /* private mode / quota */
  }
  return ids;
}

interface Report {
  id: string;
  createdAt: string;
  scoresJson: string;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [reports, setReports] = useState<Report[]>([]);
  const [codes, setCodes] = useState<{ id: string; code: string; usedAt: string | null }[]>([]);
  const [questionnaires, setQuestionnaires] = useState<PatientQuestionnaireItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [resumeQuestionnaireIds, setResumeQuestionnaireIds] = useState<string[]>(() => scanResumeLaterIds());
  const [startingQuestionnaireAccessCodeId, setStartingQuestionnaireAccessCodeId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role !== 'PATIENT') return;
    setResumeQuestionnaireIds(scanResumeLaterIds());
    Promise.all([
      api<Report[]>('/reports'),
      api<{ id: string; code: string; usedAt: string | null }[]>('/codes/my'),
      api<{ questionnaires: PatientQuestionnaireItem[] }>('/codes/my-questionnaires'),
    ])
      .then(([r, c, q]) => {
        setReports(r);
        setCodes(c);
        setQuestionnaires(q.questionnaires);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  if (user?.role !== 'PATIENT') {
    if (user?.role === 'THERAPIST') return (window.location.href = '/therapist');
    if (user?.role === 'ADMIN') return (window.location.href = '/admin');
    return null;
  }

  const paymentSuccess = new URLSearchParams(window.location.search).get('payment') === 'success';

  const startAssignedQuestionnaire = async (accessCodeId: string) => {
    setStartingQuestionnaireAccessCodeId(accessCodeId);
    try {
      const r = await api<{ questionnaireResponseId: string }>('/codes/my-questionnaires/' + accessCodeId + '/start', {
        method: 'POST',
      });
      window.location.href = `/questionnaire/${r.questionnaireResponseId}`;
    } catch (err) {
      console.error(err);
    } finally {
      setStartingQuestionnaireAccessCodeId(null);
    }
  };

  return (
    <div className={styles.dashboard}>
      <h1>{t('dashboard.welcome', { name: user?.firstName })}</h1>
      {paymentSuccess && (
        <div className={styles.success}>
          {t('dashboard.paymentSuccess')}
        </div>
      )}
      {resumeQuestionnaireIds.map((responseId) => (
        <div key={responseId} className={styles.resumeLaterBanner} role="status">
          <p className={styles.resumeLaterText}>{t('dashboard.questionnaireResumePrompt')}</p>
          <div className={styles.resumeLaterActions}>
            <Link to={`/questionnaire/${responseId}`} className={styles.resumeLaterLink}>
              {t('dashboard.questionnaireResumeContinue')}
            </Link>
            <button
              type="button"
              className={styles.resumeLaterDismiss}
              onClick={() => {
                try {
                  localStorage.removeItem(`${RESUME_LATER_PREFIX}${responseId}`);
                } catch {
                  /* ignore */
                }
                setResumeQuestionnaireIds(scanResumeLaterIds());
              }}
            >
              {t('dashboard.questionnaireResumeDismiss')}
            </button>
          </div>
        </div>
      ))}
      <section className={styles.section}>
        <h2>{t('dashboard.yourQuestionnaires')}</h2>
        <p className={styles.sectionIntro}>{t('dashboard.questionnairesIntro')}</p>
        {questionnaires === null ? (
          <div className={styles.loading}>{t('common.loading')}</div>
        ) : questionnaires.length === 0 ? (
          <p className={styles.empty}>{t('dashboard.noCodes')}</p>
        ) : (
          <PatientQuestionnairesList
            items={questionnaires}
            t={t}
            onStartQuestionnaire={startAssignedQuestionnaire}
            startingAccessCodeId={startingQuestionnaireAccessCodeId}
          />
        )}
      </section>
      <section className={styles.section}>
        <h2>{t('dashboard.yourReports')}</h2>
        {loading ? (
          <div className={styles.loading}>{t('common.loading')}</div>
        ) : reports.length === 0 ? (
          <p className={styles.empty}>
            {t('dashboard.noReports')} <Link to="/purchase">{t('dashboard.purchaseLink')}</Link> to take the questionnaire.
          </p>
        ) : (
          <div className={styles.reportList}>
            {reports.length >= 2 && (
              <div className={styles.progressBanner}>
                <Link to="/progress" className={styles.progressLink}>
                  {t('dashboard.viewProgress')} →
                </Link>
              </div>
            )}
            {reports.map((r) => (
              <div key={r.id} className={styles.reportCard}>
                <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                <Link to={`/report/${r.id}`} className={styles.btn}>
                  {t('dashboard.viewReport')}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className={styles.section}>
        <h2>{t('dashboard.yourCodes')}</h2>
        {codes.length === 0 ? (
          <p className={styles.empty}>
            {t('dashboard.noCodes')} <Link to="/purchase">{t('nav.purchase')}</Link>
          </p>
        ) : (
          <div className={styles.codeList}>
            {codes.map((c) => (
              <div key={c.id} className={styles.codeCard}>
                <code>{c.code}</code>
                <span>{c.usedAt ? t('dashboard.used') : t('dashboard.available')}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
