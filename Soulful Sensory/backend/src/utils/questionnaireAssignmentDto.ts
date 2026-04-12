import { parseAssessmentsJson } from '../config/assessments';

type AccessCodeWithSessions = {
  id: string;
  code: string;
  assessmentsJson: string | null;
  assignedAt: Date | null;
  createdAt: Date;
  questionnaireResponses: Array<{
    id: string;
    createdAt: Date;
    completedAt: Date | null;
    report: { id: string; createdAt: Date } | null;
  }>;
};

export function accessCodeToQuestionnaireDto(c: AccessCodeWithSessions) {
  let assessments: string[] = [];
  try {
    assessments = c.assessmentsJson ? parseAssessmentsJson(c.assessmentsJson) : [];
  } catch {
    assessments = [];
  }

  const sessions = c.questionnaireResponses.map((qr) => ({
    questionnaireResponseId: qr.id,
    startedAt: qr.createdAt.toISOString(),
    completedAt: qr.completedAt?.toISOString() ?? null,
    reportId: qr.report?.id ?? null,
    reportCreatedAt: qr.report?.createdAt?.toISOString() ?? null,
  }));

  const inProgress = c.questionnaireResponses.some((qr) => qr.completedAt == null);
  const completedSessionCount = c.questionnaireResponses.filter((qr) => qr.completedAt != null).length;
  const hasSessions = c.questionnaireResponses.length > 0;

  let status: 'pending' | 'in_progress' | 'completed';
  if (!hasSessions) status = 'pending';
  else if (inProgress) status = 'in_progress';
  else status = 'completed';

  return {
    accessCodeId: c.id,
    code: c.code,
    assessments,
    assignedAt: (c.assignedAt ?? c.createdAt).toISOString(),
    status,
    completedSessionCount,
    totalSessionsStarted: c.questionnaireResponses.length,
    sessions,
  };
}
