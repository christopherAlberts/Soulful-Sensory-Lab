import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Toast from '../components/Toast';
import { ASSESSMENT_TYPES, ASSESSMENT_IDS, type AssessmentId } from '../config/assessments';
import styles from './TherapistDashboard.module.css';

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

  useEffect(() => {
    api<Patient[]>('/therapist/patients')
      .then(setPatients)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <div className={styles.page}>
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}
      <h1>Therapist Dashboard</h1>

      <section className={styles.card}>
        <h2>Request Bulk Codes</h2>
        <p>Request discounted codes from admin. Select which assessments to include (at least one required):</p>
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
            {requesting ? 'Submitting...' : 'Request Codes'}
          </button>
        </div>
      </section>

      <section className={styles.card}>
        <h2>Patients</h2>
        <p className={styles.hint}>Your assigned patients. View questionnaire status and reports.</p>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : patients.length === 0 ? (
          <p className={styles.empty}>No patients in the system yet.</p>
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
                      {p.questionnaireTaken ? 'Questionnaire completed' : 'Not yet taken'}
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
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => generateCodeForPatient(p.id)}
                      disabled={generating}
                      className={styles.generateCodeBtn}
                    >
                      {generatingForPatient === p.id ? 'Generating...' : 'Generate Code'}
                    </button>
                  </div>
                </div>
                <div className={styles.patientActions}>
                  {p.reports.length > 0 && (
                    <Link to={`/report/${p.reports[0].id}`} className={styles.viewReportBtn}>
                      View Report
                    </Link>
                  )}
                  <span className={styles.reportCount}>{p.reports.length} report(s)</span>
                </div>
              </div>
            ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
