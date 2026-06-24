import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ASSESSMENT_TYPES, type AssessmentId, ASSESSMENT_IDS } from '../config/assessments';
import styles from './Report.module.css';

type Primitive = string | number | boolean | null;
type JsonLike = Primitive | JsonLike[] | { [key: string]: JsonLike };

interface TherapistNote {
  id: string;
  content: string;
  createdAt: string;
}

interface ReportData {
  id?: string;
  patientProfileId?: string;
  questionnaireResponseId?: string;
  patientName: string;
  createdAt: string;
  scores: JsonLike;
  sentimentScores: JsonLike | null;
  additionalScores: Record<string, JsonLike> | null;
  recommendations?: JsonLike | null;
  therapistNotes?: TherapistNote[];
  followUpResponses?: unknown[];
  assessmentsIncluded?: AssessmentId[];
  questionnaireCompletedAt?: string | null;
  responseEvidence?: unknown;
  integrationInsights?: unknown;
  auditMeta?: unknown;
}

export interface ReportProps {
  previewReport?: ReportData | null;
  previewAssessments?: string;
}

function toAssessmentList(
  raw: AssessmentId[] | undefined,
  previewAssessments: string | undefined
): AssessmentId[] {
  if (Array.isArray(raw) && raw.length > 0) return raw;
  if (previewAssessments) {
    const fromQuery = previewAssessments
      .split(',')
      .map((s) => s.trim())
      .filter((id): id is AssessmentId => ASSESSMENT_IDS.includes(id as AssessmentId));
    if (fromQuery.length > 0) return fromQuery;
  }
  return ['sensory', 'sentiment'];
}

function formatLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (m) => m.toUpperCase());
}

function isPlainObject(value: unknown): value is Record<string, JsonLike> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function renderResult(value: JsonLike, prefix: string): ReactNode {
  if (value === null) {
    return <span className={styles.valueMuted}>Not available</span>;
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return <span className={styles.valuePill}>{String(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className={styles.valueMuted}>No items</span>;
    }
    return (
      <ul className={styles.resultList}>
        {value.map((item, index) => (
          <li key={`${prefix}-${index}`} className={styles.resultListItem}>
            {renderResult(item, `${prefix}-${index}`)}
          </li>
        ))}
      </ul>
    );
  }

  const entries = Object.entries(value);
  if (entries.length === 0) {
    return <span className={styles.valueMuted}>No values</span>;
  }

  return (
    <dl className={styles.resultGrid}>
      {entries.map(([key, nested]) => (
        <div key={`${prefix}-${key}`} className={styles.resultRow}>
          <dt>{formatLabel(key)}</dt>
          <dd>{renderResult(nested, `${prefix}-${key}`)}</dd>
        </div>
      ))}
    </dl>
  );
}

function assessmentResult(report: ReportData, assessmentId: AssessmentId): JsonLike | null {
  if (assessmentId === 'sensory') return report.scores;
  if (assessmentId === 'sentiment') return report.sentimentScores;
  const value = report.additionalScores?.[assessmentId];
  if (value === undefined) return null;
  return value;
}

export default function Report({ previewReport, previewAssessments }: ReportProps = {}) {
  const { id } = useParams();
  const [report, setReport] = useState<ReportData | null>(previewReport ?? null);
  const [loading, setLoading] = useState(!previewReport);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (previewReport) {
      setReport(previewReport);
      setLoading(false);
      setError(null);
      return;
    }

    if (!id) {
      setError('Missing report id');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    api<ReportData>(`/reports/${id}`)
      .then((data) => {
        if (!active) return;
        setReport(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load report');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, previewReport]);

  const assessments = useMemo(
    () => toAssessmentList(report?.assessmentsIncluded, previewAssessments),
    [report?.assessmentsIncluded, previewAssessments]
  );

  if (loading && !report) {
    return <div className={styles.stateMessage}>Loading report...</div>;
  }

  if (error && !report) {
    return <div className={styles.stateMessageError}>{error}</div>;
  }

  if (!report) {
    return <div className={styles.stateMessage}>No report data available.</div>;
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1>Assessment Report</h1>
        <p>
          <strong>Patient:</strong> {report.patientName}
        </p>
        <p>
          <strong>Generated:</strong> {new Date(report.createdAt).toLocaleString()}
        </p>
      </header>

      {assessments.map((assessmentId) => {
        const definition = ASSESSMENT_TYPES[assessmentId];
        const label = definition?.label ?? assessmentId;
        const result = assessmentResult(report, assessmentId);
        const hasResult = result !== null && !(isPlainObject(result) && Object.keys(result).length === 0);

        return (
          <details key={assessmentId} className={styles.assessmentSection}>
            <summary className={styles.assessmentSummary}>
              <span className={styles.assessmentSummaryText}>
                <span className={styles.assessmentTitle}>{label}</span>
                <span className={styles.assessmentSubtitle}>
                  {definition?.description ?? 'Assessment results'}
                </span>
              </span>
              <span className={styles.summaryRight}>
                <span className={styles.summaryStatus}>{hasResult ? 'Results ready' : 'No data'}</span>
                <span className={styles.summaryChevron} aria-hidden="true">▾</span>
              </span>
            </summary>
            <div className={styles.assessmentBody}>
              {!hasResult ? (
                <p className={styles.valueMuted}>No result data available yet for this assessment.</p>
              ) : (
                <div className={styles.resultBlock}>{renderResult(result, assessmentId)}</div>
              )}
            </div>
          </details>
        );
      })}
    </main>
  );
}
