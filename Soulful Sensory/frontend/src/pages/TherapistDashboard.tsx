import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import Toast from '../components/Toast';
import { ASSESSMENT_TYPES, ASSESSMENT_IDS, type AssessmentId } from '../config/assessments';
import { getQuestionCountForAssessment } from '../config/standardizedAssessments';
import styles from './TherapistDashboard.module.css';

interface Analytics {
  totalPatients: number;
  totalReports: number;
  dominantQuadrants: Record<string, number>;
  clinicalFlags: Record<string, number>;
  referralSuggestedCount: number;
  averageCompositeMentalHealth: number | null;
  reportsLast30Days: number;
}

interface Patient {
  id: string;
  user: { id: string; email: string; firstName: string; lastName: string };
  reports: { id: string; createdAt: string; scoresJson?: string }[];
  lastReport: { id: string; createdAt: string } | null;
  questionnaireTaken: boolean;
  reportSummary: string;
}

export default function TherapistDashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [codeRequestQty, setCodeRequestQty] = useState(10);
  const [bulkAssessments, setBulkAssessments] = useState<AssessmentId[]>(['sensory', 'sentiment']);
  const [generatingForPatient, setGeneratingForPatient] = useState<string | null>(null);
  const [patientAssessments, setPatientAssessments] = useState<Record<string, AssessmentId[]>>({});
  const [generatedCode, setGeneratedCode] = useState<{ code: string; patientName: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [tab, setTab] = useState<'patients' | 'analytics'>('patients');
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [questionCounts, setQuestionCounts] = useState<{ sensory: number; mood: number } | null>(null);

  useEffect(() => {
    api<Patient[]>('/therapist/patients')
      .then(setPatients)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api<{ sensory: number; mood: number }>('/questions/counts')
      .then(setQuestionCounts)
      .catch(() => setQuestionCounts(null));
  }, []);

  useEffect(() => {
    if (tab === 'analytics') {
      api<Analytics>('/therapist/analytics')
        .then(setAnalytics)
        .catch(console.error);
    }
  }, [tab]);

  const requestCodes = async () => {
    setRequesting(true);
    try {
      await api('/therapist/code-request', {
        method: 'POST',
        body: JSON.stringify({ quantity: codeRequestQty, assessments: bulkAssessments }),
      });
      setToast({ message: 'Code request submitted. Admin will process it.', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to submit request', type: 'error' });
    } finally {
      setRequesting(false);
    }
  };

  const getAssessmentsForPatient = (patientId: string) =>
    patientAssessments[patientId] ?? ['sensory', 'sentiment'];

  const togglePatientAssessment = (patientId: string, id: AssessmentId) => {
    const current = getAssessmentsForPatient(patientId);
    const next = current.includes(id)
      ? current.filter((a) => a !== id)
      : [...current, id];
    if (next.length === 0) return; // require at least one assessment
    setPatientAssessments((prev) => ({ ...prev, [patientId]: next }));
  };

  const generateCodeForPatient = async (patientId: string) => {
    setGenerating(true);
    setGeneratingForPatient(patientId);
    try {
      const assessments = getAssessmentsForPatient(patientId);
      const r = await api<{ code: string; patientName: string }>('/therapist/generate-code-for-patient', {
        method: 'POST',
        body: JSON.stringify({ patientId, assessments }),
      });
      setGeneratedCode({ code: r.code, patientName: r.patientName });
      setToast({ message: `Code generated for ${r.patientName}`, type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to generate code', type: 'error' });
    } finally {
      setGenerating(false);
      setGeneratingForPatient(null);
    }
  };

  const { t } = useTranslation();
  const QUADRANT_LABELS: Record<string, string> = {
    lowRegistration: 'Low Registration',
    sensationSeeking: 'Sensation Seeking',
    sensorySensitivity: 'Sensory Sensitivity',
    sensationAvoiding: 'Sensation Avoiding',
    balanced: 'Balanced',
  };

  return (
    <div className={styles.page}>
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
      <h1>{t('therapist.dashboard')}</h1>

      <div className={styles.tabs}>
        <button
          className={tab === 'patients' ? styles.tabActive : styles.tab}
          onClick={() => setTab('patients')}
        >
          {t('therapist.patients')}
        </button>
        <button
          className={tab === 'analytics' ? styles.tabActive : styles.tab}
          onClick={() => setTab('analytics')}
        >
          {t('therapist.analytics')}
        </button>
      </div>

      {tab === 'analytics' && (
        <section className={styles.card}>
          <h2>{t('therapist.practiceAnalytics')}</h2>
          {analytics ? (
            <div className={styles.analyticsGrid}>
              <div className={styles.analyticsStat}>
                <span className={styles.analyticsValue}>{analytics.totalPatients}</span>
                <span className={styles.analyticsLabel}>{t('therapist.totalPatients')}</span>
              </div>
              <div className={styles.analyticsStat}>
                <span className={styles.analyticsValue}>{analytics.totalReports}</span>
                <span className={styles.analyticsLabel}>{t('therapist.totalReports')}</span>
              </div>
              <div className={styles.analyticsStat}>
                <span className={styles.analyticsValue}>{analytics.reportsLast30Days}</span>
                <span className={styles.analyticsLabel}>{t('therapist.reportsLast30Days')}</span>
              </div>
              {analytics.averageCompositeMentalHealth != null && (
                <div className={styles.analyticsStat}>
                  <span className={styles.analyticsValue}>{analytics.averageCompositeMentalHealth}</span>
                  <span className={styles.analyticsLabel}>{t('therapist.avgMentalHealthIndex')}</span>
                </div>
              )}
              <div className={styles.analyticsStat}>
                <span className={styles.analyticsValue}>{analytics.referralSuggestedCount}</span>
                <span className={styles.analyticsLabel}>{t('therapist.referralSuggested')}</span>
              </div>
              {Object.keys(analytics.dominantQuadrants).length > 0 && (
                <div className={styles.analyticsBlock}>
                  <h3>{t('therapist.dominantQuadrants')}</h3>
                  <ul>
                    {Object.entries(analytics.dominantQuadrants)
                      .sort((a, b) => b[1] - a[1])
                      .map(([q, n]) => (
                        <li key={q}>{QUADRANT_LABELS[q] || q}: {n}</li>
                      ))}
                  </ul>
                </div>
              )}
              {Object.keys(analytics.clinicalFlags).length > 0 && (
                <div className={styles.analyticsBlock}>
                  <h3>{t('therapist.clinicalFlags')}</h3>
                  <ul>
                    {Object.entries(analytics.clinicalFlags).map(([f, n]) => (
                      <li key={f}>{f.replace(/([A-Z])/g, ' $1').trim()}: {n}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.loading}>{t('therapist.loadingAnalytics')}</div>
          )}
        </section>
      )}

      {tab === 'patients' && (
      <>
      <section className={styles.card}>
        <h2>{t('therapist.requestBulkCodes')}</h2>
        <p>Request discounted codes from admin. Select which assessments to include (at least one required):</p>
        <p className={styles.questionCountHint}>
          <strong>
            {bulkAssessments.reduce((sum, id) => sum + getQuestionCountForAssessment(id, {
              sensoryCount: questionCounts?.sensory,
              moodCount: questionCounts?.mood,
            }), 0)}
          </strong> questions in questionnaire
        </p>
        <div className={styles.assessmentCheckboxes}>
          {ASSESSMENT_IDS.map((id) => (
            <label key={id} className={styles.checkLabel}>
              <input
                type="checkbox"
                checked={bulkAssessments.includes(id)}
                onChange={() => {
                  const next = bulkAssessments.includes(id) ? bulkAssessments.filter((a) => a !== id) : [...bulkAssessments, id];
                  if (next.length > 0) setBulkAssessments(next);
                }}
              />
              {ASSESSMENT_TYPES[id].label}
              <span className={styles.assessmentQuestionCount}>
                ({getQuestionCountForAssessment(id, { sensoryCount: questionCounts?.sensory, moodCount: questionCounts?.mood })} questions)
              </span>
            </label>
          ))}
        </div>
        <div className={styles.requestRow}>
          <select
            value={codeRequestQty}
            onChange={(e) => setCodeRequestQty(parseInt(e.target.value))}
          >
            {[5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>{n} codes</option>
            ))}
          </select>
          <button onClick={requestCodes} disabled={requesting}>
            {requesting ? t('therapist.submitting') : t('therapist.requestCodes')}
          </button>
        </div>
      </section>

      <section className={styles.card}>
        <h2>{t('therapist.patients')}</h2>
        <p className={styles.hint}>{t('therapist.yourPatients')}</p>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : patients.length === 0 ? (
          <p className={styles.empty}>{t('therapist.noPatients')}</p>
        ) : (
          <>
            {generatedCode && (
              <div className={styles.generatedCodeBanner}>
                <strong>Code for {generatedCode.patientName}:</strong>
                <code>{generatedCode.code}</code>
                <button type="button" onClick={() => setGeneratedCode(null)} className={styles.dismissCode}>
                  Dismiss
                </button>
              </div>
            )}
            <div className={styles.patientList}>
            {patients.map((p) => (
              <div key={p.id} className={styles.patientRow}>
                <div className={styles.patientInfo}>
                  <strong>{p.user.firstName} {p.user.lastName}</strong>
                  <span className={styles.email}>{p.user.email}</span>
                  <div className={styles.status}>
                    <span className={p.questionnaireTaken ? styles.badgeComplete : styles.badgePending}>
                      {p.questionnaireTaken ? t('therapist.questionnaireComplete') : t('therapist.notYetTaken')}
                    </span>
                  </div>
                  {p.reportSummary && (
                    <p className={styles.summary}>{p.reportSummary}</p>
                  )}
                  <div className={styles.patientCodeSection}>
                    <span className={styles.patientCodeLabel}>Generate code for this patient:</span>
                    <div className={styles.patientAssessmentCheckboxes}>
                      {ASSESSMENT_IDS.map((id) => (
                        <label key={id} className={styles.checkLabel}>
                          <input
                            type="checkbox"
                            checked={getAssessmentsForPatient(p.id).includes(id)}
                            onChange={() => togglePatientAssessment(p.id, id)}
                          />
                          {ASSESSMENT_TYPES[id].label}
                          <span className={styles.assessmentQuestionCount}>
                            ({getQuestionCountForAssessment(id, { sensoryCount: questionCounts?.sensory, moodCount: questionCounts?.mood })} questions)
                          </span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => generateCodeForPatient(p.id)}
                      disabled={generating}
                      className={styles.generateCodeBtn}
                    >
                      {generatingForPatient === p.id ? t('therapist.generating') : t('therapist.generateCode')}
                    </button>
                  </div>
                </div>
                <div className={styles.patientActions}>
                  {p.reports.length > 0 && (
                    <Link to={`/report/${p.reports[0].id}`} className={styles.viewReportBtn}>
                      {t('therapist.viewReport')}
                    </Link>
                  )}
                  {p.reports.length >= 2 && (
                    <Link to={`/progress?patientProfileId=${p.id}`} className={styles.progressLink}>
                      {t('therapist.viewProgress')}
                    </Link>
                  )}
                  <span className={styles.reportCount}>{t('therapist.reportsCount', { count: p.reports.length })}</span>
                </div>
              </div>
            ))}
            </div>
          </>
        )}
      </section>
      </>
      )}
    </div>
  );
}
