import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import Toast from '../components/Toast';
import AssessmentBatteryPicker from '../components/AssessmentBatteryPicker/AssessmentBatteryPicker';
import type { AssessmentId } from '../config/assessments';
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
  dateOfBirth: string | null;
  phone: string | null;
  lifeStage: string | null;
  profileCreatedAt: string;
  reports: { id: string; createdAt: string; scoresJson?: string }[];
  lastReport: { id: string; createdAt: string } | null;
  questionnaireTaken: boolean;
  reportSummary: string;
}

type CodeStatus = 'unassigned' | 'assigned' | 'in_progress' | 'completed';

interface TherapistCodeRow {
  id: string;
  code: string;
  createdAt: string;
  assignedAt: string | null;
  expiresAt: string | null;
  usedAt: string | null;
  assessmentsJson: string | null;
  patient: {
    patientProfileId: string | null;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  completionsCount: number;
  inProgress: boolean;
  lastReportAt: string | null;
  status: CodeStatus;
  canChangePatientAssignment: boolean;
}

interface TherapistCodesPayload {
  summary: {
    total: number;
    poolUnassigned: number;
    linkedToPatients: number;
    inProgress: number;
    totalCompletions: number;
  };
  codes: TherapistCodeRow[];
}

function shortAssessmentsLabel(json: string | null): string {
  if (!json) return '—';
  try {
    const arr = JSON.parse(json) as unknown;
    if (Array.isArray(arr) && arr.every((x) => typeof x === 'string')) {
      const s = arr as string[];
      return s.slice(0, 5).join(', ') + (s.length > 5 ? '…' : '');
    }
  } catch {
    /* ignore */
  }
  return '—';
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
  const [tab, setTab] = useState<'patients' | 'analytics' | 'codeRequests'>('patients');
  const [expandedPatientId, setExpandedPatientId] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [questionCounts, setQuestionCounts] = useState<{ sensory: number; mood: number } | null>(null);
  const [codesPayload, setCodesPayload] = useState<TherapistCodesPayload | null>(null);
  const [codesLoading, setCodesLoading] = useState(false);
  const [assignSelect, setAssignSelect] = useState<Record<string, string>>({});
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const { t } = useTranslation();

  const loadPatients = useCallback(() => {
    return api<Patient[]>('/therapist/patients').then(setPatients).catch(console.error);
  }, []);

  useEffect(() => {
    loadPatients().finally(() => setLoading(false));
  }, [loadPatients]);

  useEffect(() => {
    api<{ sensory: number; mood: number }>('/questions/counts')
      .then(setQuestionCounts)
      .catch(() => setQuestionCounts(null));
  }, []);

  const loadCodes = useCallback(() => {
    setCodesLoading(true);
    return api<TherapistCodesPayload>('/therapist/access-codes')
      .then(setCodesPayload)
      .catch(() => {
        setCodesPayload(null);
        setToast({ message: t('therapist.codesLoadError'), type: 'error' });
      })
      .finally(() => setCodesLoading(false));
  }, [t]);

  useEffect(() => {
    if (tab === 'codeRequests') {
      loadCodes();
    }
  }, [tab, loadCodes]);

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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit request';
      setToast({ message, type: 'error' });
    } finally {
      setRequesting(false);
    }
  };

  const getAssessmentsForPatient = (patientId: string) =>
    patientAssessments[patientId] ?? ['sensory', 'sentiment'];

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
      await loadPatients();
      if (tab === 'codeRequests') await loadCodes();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to generate code';
      setToast({ message, type: 'error' });
    } finally {
      setGenerating(false);
      setGeneratingForPatient(null);
    }
  };

  const patientProfileIdForCodeRow = (row: TherapistCodeRow): string => {
    const patient = row.patient;
    if (!patient) return '';
    if (patient.patientProfileId) return patient.patientProfileId;
    const match = patients.find((p) => p.user.id === patient.userId);
    return match?.id ?? '';
  };

  const assignCodeToPatient = async (codeId: string) => {
    const row = codesPayload?.codes.find((c) => c.id === codeId);
    const fallback = row ? patientProfileIdForCodeRow(row) : '';
    const patientProfileId = assignSelect[codeId] ?? fallback;
    if (!patientProfileId) return;
    setAssigningId(codeId);
    try {
      await api(`/therapist/access-codes/${codeId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ patientProfileId }),
      });
      setToast({ message: t('therapist.codesAssignSuccess'), type: 'success' });
      setAssignSelect((prev) => {
        const next = { ...prev };
        delete next[codeId];
        return next;
      });
      await loadCodes();
      await loadPatients();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('therapist.codesAssignError');
      setToast({ message, type: 'error' });
    } finally {
      setAssigningId(null);
    }
  };

  const unassignCode = async (codeId: string) => {
    setAssigningId(codeId);
    try {
      await api(`/therapist/access-codes/${codeId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ patientProfileId: null }),
      });
      setToast({ message: t('therapist.codesUnassignSuccess'), type: 'success' });
      setAssignSelect((prev) => {
        const next = { ...prev };
        delete next[codeId];
        return next;
      });
      await loadCodes();
      await loadPatients();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('therapist.codesAssignError');
      setToast({ message, type: 'error' });
    } finally {
      setAssigningId(null);
    }
  };

  const lifeStageLabel = (stage: string | null) => {
    if (!stage) return null;
    const key = `therapist.lifeStage.${stage}`;
    const translated = t(key);
    return translated === key ? stage.replace(/_/g, ' ') : translated;
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (iso: string | null) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const togglePatient = (id: string) => {
    setExpandedPatientId((prev) => (prev === id ? null : id));
  };

  const statusLabel = (status: CodeStatus) => {
    const map: Record<CodeStatus, string> = {
      unassigned: 'therapist.codesStatusUnassigned',
      assigned: 'therapist.codesStatusAssigned',
      in_progress: 'therapist.codesStatusInProgress',
      completed: 'therapist.codesStatusCompleted',
    };
    return t(map[status]);
  };

  const QUADRANT_LABELS: Record<string, string> = {
    lowRegistration: 'Low Registration',
    sensationSeeking: 'Sensation Seeking',
    sensorySensitivity: 'Sensory Sensitivity',
    sensationAvoiding: 'Sensation Avoiding',
    balanced: 'Balanced',
  };

  const CODE_STATUS_CLASS: Record<CodeStatus, string> = {
    unassigned: styles.codeStatusUnassigned,
    assigned: styles.codeStatusAssigned,
    in_progress: styles.codeStatusInProgress,
    completed: styles.codeStatusCompleted,
  };

  return (
    <div className={styles.page}>
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
      <h1>{t('therapist.dashboard')}</h1>

      <div className={styles.tabs}>
        <button
          type="button"
          className={tab === 'patients' ? styles.tabActive : styles.tab}
          onClick={() => setTab('patients')}
        >
          {t('therapist.patients')}
        </button>
        <button
          type="button"
          className={tab === 'codeRequests' ? styles.tabActive : styles.tab}
          onClick={() => setTab('codeRequests')}
        >
          {t('therapist.codeRequestsTab')}
        </button>
        <button
          type="button"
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

      {tab === 'codeRequests' && (
        <>
          <section className={styles.card}>
            <h2>{t('therapist.codesOverviewTitle')}</h2>
            <p className={styles.hint}>{t('therapist.codesOverviewHint')}</p>
            {codesLoading && !codesPayload ? (
              <div className={styles.loading}>{t('common.loading')}</div>
            ) : codesPayload ? (
              <>
                <div className={styles.codesSummaryRow}>
                  <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{codesPayload.summary.total}</span>
                    <span className={styles.summaryLabel}>{t('therapist.codesSummaryTotal')}</span>
                  </div>
                  <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{codesPayload.summary.poolUnassigned}</span>
                    <span className={styles.summaryLabel}>{t('therapist.codesSummaryPool')}</span>
                  </div>
                  <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{codesPayload.summary.linkedToPatients}</span>
                    <span className={styles.summaryLabel}>{t('therapist.codesSummaryLinked')}</span>
                  </div>
                  <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{codesPayload.summary.inProgress}</span>
                    <span className={styles.summaryLabel}>{t('therapist.codesSummaryInProgress')}</span>
                  </div>
                  <div className={styles.summaryCard}>
                    <span className={styles.summaryValue}>{codesPayload.summary.totalCompletions}</span>
                    <span className={styles.summaryLabel}>{t('therapist.codesSummaryCompletions')}</span>
                  </div>
                </div>

                <div className={styles.codesTableWrap}>
                  <table className={styles.codesTable}>
                    <thead>
                      <tr>
                        <th scope="col">{t('therapist.codesTableCode')}</th>
                        <th scope="col">{t('therapist.codesTableStatus')}</th>
                        <th scope="col">{t('therapist.codesTablePatient')}</th>
                        <th scope="col">{t('therapist.codesTableAssigned')}</th>
                        <th scope="col">{t('therapist.codesTableSessions')}</th>
                        <th scope="col">{t('therapist.codesTableLastReport')}</th>
                        <th scope="col">{t('therapist.codesTableActions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {codesPayload.codes.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <code className={styles.codeMono}>{row.code}</code>
                            <div className={styles.codeMeta}>{shortAssessmentsLabel(row.assessmentsJson)}</div>
                          </td>
                          <td>
                            <span className={`${styles.codeStatusBadge} ${CODE_STATUS_CLASS[row.status]}`}>
                              {statusLabel(row.status)}
                            </span>
                          </td>
                          <td>
                            {row.patient ? (
                              <>
                                <span className={styles.codePatientName}>
                                  {row.patient.firstName} {row.patient.lastName}
                                </span>
                                <span className={styles.codePatientEmail}>{row.patient.email}</span>
                              </>
                            ) : (
                              <span className={styles.muted}>—</span>
                            )}
                          </td>
                          <td>{formatDateTime(row.assignedAt)}</td>
                          <td>{row.completionsCount}</td>
                          <td>{formatDateTime(row.lastReportAt)}</td>
                          <td>
                            {row.status === 'unassigned' && patients.length > 0 ? (
                              <div className={styles.assignCell}>
                                <select
                                  aria-label={t('therapist.codesAssignPatient')}
                                  value={assignSelect[row.id] ?? ''}
                                  onChange={(e) =>
                                    setAssignSelect((prev) => ({ ...prev, [row.id]: e.target.value }))
                                  }
                                >
                                  <option value="">{t('therapist.codesSelectPatient')}</option>
                                  {patients.map((p) => (
                                    <option key={p.id} value={p.id}>
                                      {p.user.firstName} {p.user.lastName}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  className={styles.assignBtn}
                                  disabled={!assignSelect[row.id] || assigningId === row.id}
                                  onClick={() => assignCodeToPatient(row.id)}
                                >
                                  {assigningId === row.id ? t('therapist.codesAssigning') : t('therapist.codesAssign')}
                                </button>
                              </div>
                            ) : row.status === 'unassigned' ? (
                              <span className={styles.muted}>{t('therapist.codesNoPatientsForAssign')}</span>
                            ) : row.patient && row.canChangePatientAssignment ? (
                              <div className={styles.assignCell}>
                                <button
                                  type="button"
                                  className={styles.unassignBtn}
                                  disabled={assigningId === row.id}
                                  onClick={() => unassignCode(row.id)}
                                >
                                  {assigningId === row.id ? t('therapist.codesUnassigning') : t('therapist.codesReturnToPool')}
                                </button>
                                {patients.length > 0 ? (
                                  <>
                                    <select
                                      aria-label={t('therapist.codesReassignPatient')}
                                      value={
                                        assignSelect[row.id] ?? patientProfileIdForCodeRow(row)
                                      }
                                      onChange={(e) =>
                                        setAssignSelect((prev) => ({ ...prev, [row.id]: e.target.value }))
                                      }
                                    >
                                      {patients.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.user.firstName} {p.user.lastName}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      className={styles.assignBtn}
                                      disabled={
                                        assigningId === row.id ||
                                        (assignSelect[row.id] ?? patientProfileIdForCodeRow(row)) ===
                                          patientProfileIdForCodeRow(row)
                                      }
                                      onClick={() => assignCodeToPatient(row.id)}
                                    >
                                      {assigningId === row.id
                                        ? t('therapist.codesAssigning')
                                        : t('therapist.codesUpdateAssignment')}
                                    </button>
                                  </>
                                ) : null}
                              </div>
                            ) : (
                              <span className={styles.muted} title={t('therapist.codesLockedHint')}>
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {codesPayload.codes.length === 0 && (
                  <p className={styles.empty}>{t('therapist.codesEmpty')}</p>
                )}
              </>
            ) : (
              <p className={styles.empty}>{t('therapist.codesLoadError')}</p>
            )}
          </section>

          <section className={styles.card}>
            <h2>{t('therapist.codesRequestSection')}</h2>
            <p>{t('therapist.codeRequestsIntro')}</p>
            <p className={styles.questionCountHint}>
              <strong>
                {bulkAssessments.reduce((sum, id) => sum + getQuestionCountForAssessment(id, {
                  sensoryCount: questionCounts?.sensory,
                  moodCount: questionCounts?.mood,
                }), 0)}
              </strong>{' '}
              {t('therapist.questionsInQuestionnaire')}
            </p>
            <AssessmentBatteryPicker
              selected={bulkAssessments}
              onChange={setBulkAssessments}
              sensoryCount={questionCounts?.sensory}
              moodCount={questionCounts?.mood}
            />
            <div className={styles.requestRow}>
              <select
                value={codeRequestQty}
                onChange={(e) => setCodeRequestQty(parseInt(e.target.value, 10))}
                aria-label={t('therapist.codeQuantity')}
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {t('therapist.nCodes', { count: n })}
                  </option>
                ))}
              </select>
              <button type="button" onClick={requestCodes} disabled={requesting}>
                {requesting ? t('therapist.submitting') : t('therapist.requestCodes')}
              </button>
            </div>
          </section>
        </>
      )}

      {tab === 'patients' && (
        <section className={styles.card}>
          <h2>{t('therapist.patients')}</h2>
          <p className={styles.hint}>{t('therapist.yourPatients')}</p>
          {loading ? (
            <div className={styles.loading}>{t('common.loading')}</div>
          ) : patients.length === 0 ? (
            <p className={styles.empty}>{t('therapist.noPatients')}</p>
          ) : (
            <>
              {generatedCode && (
                <div className={styles.generatedCodeBanner}>
                  <strong>{t('therapist.codeForPatient', { name: generatedCode.patientName })}</strong>
                  <code>{generatedCode.code}</code>
                  <button type="button" onClick={() => setGeneratedCode(null)} className={styles.dismissCode}>
                    {t('therapist.dismissCode')}
                  </button>
                </div>
              )}
              <ul className={styles.patientList}>
                {patients.map((p) => {
                  const open = expandedPatientId === p.id;
                  return (
                    <li key={p.id} className={styles.patientCard}>
                      <button
                        type="button"
                        className={styles.patientSummary}
                        onClick={() => togglePatient(p.id)}
                        aria-expanded={open}
                      >
                        <span className={styles.patientSummaryMain}>
                          <span className={styles.patientName}>
                            {p.user.firstName} {p.user.lastName}
                          </span>
                          <span className={styles.email}>{p.user.email}</span>
                        </span>
                        <span className={styles.patientSummaryMeta}>
                          <span className={p.reports.length > 0 ? styles.badgeComplete : styles.badgePending}>
                            {p.reports.length > 0
                              ? t('therapist.completedSessionsShort', { count: p.reports.length })
                              : t('therapist.notYetTaken')}
                          </span>
                          <span className={styles.expandIcon} aria-hidden>
                            {open ? '▾' : '▸'}
                          </span>
                        </span>
                      </button>
                      {open && (
                        <div className={styles.patientDetail}>
                          <dl className={styles.detailGrid}>
                            <dt>{t('therapist.fieldEmail')}</dt>
                            <dd>{p.user.email}</dd>
                            <dt>{t('therapist.fieldDateOfBirth')}</dt>
                            <dd>{formatDate(p.dateOfBirth) ?? '—'}</dd>
                            <dt>{t('therapist.fieldPhone')}</dt>
                            <dd>{p.phone?.trim() || '—'}</dd>
                            <dt>{t('therapist.fieldLifeStage')}</dt>
                            <dd>{lifeStageLabel(p.lifeStage) ?? '—'}</dd>
                            <dt>{t('therapist.fieldProfileSince')}</dt>
                            <dd>{formatDate(p.profileCreatedAt) ?? '—'}</dd>
                            <dt>{t('therapist.fieldReports')}</dt>
                            <dd>{t('therapist.reportsCount', { count: p.reports.length })}</dd>
                          </dl>
                          {p.reportSummary && (
                            <div className={styles.detailSummary}>
                              <span className={styles.detailSummaryLabel}>{t('therapist.latestReportSummary')}</span>
                              <p>{p.reportSummary}</p>
                            </div>
                          )}
                          {p.reports.length > 0 && (
                            <div className={styles.reportRounds}>
                              <span className={styles.reportRoundsLabel}>{t('therapist.questionnaireSessions')}</span>
                              <ol className={styles.reportRoundsList}>
                                {p.reports.map((r, idx) => (
                                  <li key={r.id}>
                                    <Link to={`/report/${r.id}`} className={styles.reportRoundLink}>
                                      {t('therapist.questionnaireSessionN', { n: p.reports.length - idx })} — {formatDateTime(r.createdAt)}
                                    </Link>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}
                          <div className={styles.patientCodeSection}>
                            <span className={styles.patientCodeLabel}>{t('therapist.generateCodeForPatient')}</span>
                            <AssessmentBatteryPicker
                              selected={getAssessmentsForPatient(p.id)}
                              onChange={(next) =>
                                setPatientAssessments((prev) => ({
                                  ...prev,
                                  [p.id]: next,
                                }))
                              }
                              sensoryCount={questionCounts?.sensory}
                              moodCount={questionCounts?.mood}
                            />
                            <button
                              type="button"
                              onClick={() => generateCodeForPatient(p.id)}
                              disabled={generating}
                              className={styles.generateCodeBtn}
                            >
                              {generatingForPatient === p.id ? t('therapist.generating') : t('therapist.generateCode')}
                            </button>
                          </div>
                          <div className={styles.patientDetailActions}>
                            {p.reports.length >= 2 && (
                              <Link to={`/progress?patientProfileId=${p.id}`} className={styles.progressLink}>
                                {t('therapist.viewProgress')}
                              </Link>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
