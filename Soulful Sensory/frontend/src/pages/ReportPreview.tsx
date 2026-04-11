/**
 * Test/sample report preview showing how a report will look for the selected questionnaires.
 * Uses the Report component with preview data so the layout matches real reports.
 */

import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { ASSESSMENT_IDS, type AssessmentId } from '../config/assessments';
import Report, { type ReportProps } from './Report';

type PreviewReport = NonNullable<ReportProps['previewReport']>;

/** localStorage: survives handoff to a new tab (sessionStorage does not). */
const PREVIEW_HANDOFF_KEY = 'ss:admin-report-preview';

export default function ReportPreview() {
  const [searchParams] = useSearchParams();
  const [previewReport, setPreviewReport] = useState<PreviewReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const assessmentsParam = searchParams.get('assessments');
  const source = searchParams.get('source');
  const assessments: AssessmentId[] = assessmentsParam
    ? assessmentsParam.split(',').filter((id): id is AssessmentId => ASSESSMENT_IDS.includes(id as AssessmentId))
    : ['sensory', 'sentiment'];
  const assessmentsList: AssessmentId[] = assessments.length > 0 ? assessments : (['sensory', 'sentiment'] as AssessmentId[]);
  const assessmentsQuery = assessmentsList.join(',');

  useEffect(() => {
    setLoading(true);
    setError(null);

    if (source === 'session') {
      try {
        const raw = localStorage.getItem(PREVIEW_HANDOFF_KEY);
        if (!raw) {
          setError('No preview data found. Return to the admin demo and generate the report again.');
          setPreviewReport(null);
          setLoading(false);
          return;
        }
        const data = JSON.parse(raw) as PreviewReport & { assessmentsIncluded?: AssessmentId[] };
        localStorage.removeItem(PREVIEW_HANDOFF_KEY);
        setPreviewReport({
          patientName: data.patientName ?? 'Sample Patient (Preview)',
          createdAt: data.createdAt ?? new Date().toISOString(),
          scores: data.scores,
          sentimentScores: data.sentimentScores ?? null,
          additionalScores: data.additionalScores ?? null,
          recommendations: data.recommendations ?? null,
          therapistNotes: data.therapistNotes ?? [],
          followUpResponses: data.followUpResponses ?? [],
          assessmentsIncluded: data.assessmentsIncluded ?? assessmentsList,
          questionnaireCompletedAt: data.questionnaireCompletedAt ?? null,
          responseEvidence: data.responseEvidence ?? undefined,
          integrationInsights: data.integrationInsights ?? undefined,
          auditMeta: data.auditMeta ?? undefined,
          patientProfileId: undefined,
          questionnaireResponseId: undefined,
        });
      } catch {
        setError('Could not read preview data.');
        setPreviewReport(null);
      } finally {
        setLoading(false);
      }
      return;
    }

    const q = `?assessments=${encodeURIComponent(assessmentsQuery)}`;
    // Prefer WAF-safe path (see backend index.ts); fall back to reports router if needed.
    const load = () =>
      api<PreviewReport>(`/report-preview${q}`, { cache: 'no-store' }).catch(() =>
        api<PreviewReport>(`/reports/preview${q}`, { cache: 'no-store' })
      );
    load()
      .then((data) => {
        setPreviewReport({
          patientName: data.patientName ?? 'Sample Patient (Preview)',
          createdAt: data.createdAt ?? new Date().toISOString(),
          scores: data.scores,
          sentimentScores: data.sentimentScores ?? null,
          additionalScores: data.additionalScores ?? null,
          recommendations: data.recommendations ?? null,
          therapistNotes: data.therapistNotes ?? [],
          followUpResponses: data.followUpResponses ?? [],
          assessmentsIncluded: data.assessmentsIncluded ?? assessmentsList,
          questionnaireCompletedAt: data.questionnaireCompletedAt ?? null,
          responseEvidence: data.responseEvidence ?? undefined,
          integrationInsights: data.integrationInsights ?? undefined,
          auditMeta: data.auditMeta ?? undefined,
          patientProfileId: undefined,
          questionnaireResponseId: undefined,
        });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load preview');
        setPreviewReport(null);
      })
      .finally(() => setLoading(false));
  }, [assessmentsQuery, source]);

  if (loading && !previewReport) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        Loading preview...
      </div>
    );
  }

  if (error && !previewReport) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--error)' }}>
        {error}
      </div>
    );
  }

  if (!previewReport) {
    return null;
  }

  return (
    <Report
      previewReport={previewReport}
      previewAssessments={assessmentsQuery}
    />
  );
}
