/**
 * Build live report preview payloads from real questionnaire answers (admin demo).
 */

import type { PrismaClient, Question } from '@prisma/client';
import type { QuestionResponse } from '@prisma/client';
import {
  ASSESSMENT_IDS,
  type AssessmentId,
  buildSectionOrder,
  includesAssessment,
} from '../config/assessments';
import { getQuestionsForAssessment } from '../config/standardizedAssessments';
import { calculateScores } from './scoring';
import { calculateSentiment } from './sentiment';
import { scoreStandardizedAssessments, computeSensoryMentalHealthCorrelation } from './assessmentScoring';
import { buildReportResponseEvidence } from './reportEvidence';
import { generateReportRecommendations } from './reportRecommendations';
import { gatherReportIntegrationInsights } from './integrations/gatherReportIntegrations';
import { batteryFingerprint, QUESTIONNAIRE_SCHEMA_VERSION } from '../config/reportAudit';
import { normalizeClinicalStyle } from '../config/clinicalStyle';

export const PREVIEW_STANDARDIZED_IDS = [
  'phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2',
  'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'gsq30', 'aasp', 'spm2', 'hsps', 'intero', 'burnout', 'asrs', 'tas20', 'ders16', 'minispin',
  'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10', 'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang',
  'cesd20', 'tipi', 'pcptsd5', 'audit10', 'minipip20', 'phq15', 'pss10',
] as const;

function passesBranching(
  q: { showIfQuestionId: string | null; showIfOperator: string | null; showIfValue: number | null },
  answeredMap: Record<string, number>
): boolean {
  if (!q.showIfQuestionId || q.showIfValue == null) return true;
  const trigger = answeredMap[q.showIfQuestionId];
  if (trigger === undefined) return false;
  switch (q.showIfOperator) {
    case 'gte':
      return trigger >= q.showIfValue;
    case 'lte':
      return trigger <= q.showIfValue;
    case 'eq':
      return trigger === q.showIfValue;
    case 'neq':
      return trigger !== q.showIfValue;
    default:
      return true;
  }
}

export async function loadPreviewSectionOrder(
  prisma: PrismaClient,
  assessments: AssessmentId[]
): Promise<AssessmentId[]> {
  const orderMode = await prisma.systemSettings
    .findUnique({ where: { key: 'questionnaire_order' } })
    .then((s) => (s?.value === 'random' ? 'random' : 'specific'));
  return buildSectionOrder(assessments, orderMode);
}

export async function getSensoryUnansweredQueue(
  prisma: PrismaClient,
  assessments: AssessmentId[],
  answeredMap: Record<string, number>,
  deferredSensoryQuestionIds: string[] = []
): Promise<{ unanswered: Question[]; flowOrderIds: string[] }> {
  const includeSensory = includesAssessment(assessments, 'sensory');
  if (!includeSensory) return { unanswered: [], flowOrderIds: [] };

  const deferred = new Set(deferredSensoryQuestionIds);

  const parents = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: null, scaleType: 'Likert' },
    orderBy: { orderIndex: 'asc' },
  });
  const subQuestions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: { not: null }, scaleType: 'Likert' },
    orderBy: [{ parentQuestionId: 'asc' }, { orderIndex: 'asc' }],
  });

  const allQuestions: Question[] = [];
  for (const q of parents) {
    if (!passesBranching(q, answeredMap)) continue;
    allQuestions.push(q);
    const subs = subQuestions.filter((s) => s.parentQuestionId === q.id);
    for (const sub of subs) allQuestions.push(sub);
  }

  const flowOrderIds = allQuestions.map((q) => q.id);
  const unanswered = allQuestions.filter(
    (q) => answeredMap[q.id] === undefined && !deferred.has(q.id)
  );
  return { unanswered, flowOrderIds };
}

/** Required sensory question ids for a given answer map (same rules as questionnaire complete). */
export async function getRequiredSensoryQuestionIds(
  prisma: PrismaClient,
  assessments: AssessmentId[],
  answeredMap: Record<string, number>
): Promise<string[]> {
  const includeSensory = includesAssessment(assessments, 'sensory');
  if (!includeSensory) return [];

  const parents = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: null, scaleType: 'Likert' },
    orderBy: { orderIndex: 'asc' },
  });
  const subQuestions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: { not: null }, scaleType: 'Likert' },
  });

  const required: string[] = [];
  for (const q of parents) {
    if (!passesBranching(q, answeredMap)) continue;
    required.push(q.id);
    subQuestions.filter((s) => s.parentQuestionId === q.id).forEach((s) => required.push(s.id));
  }
  return required;
}

function normalizeAssessments(raw: unknown): AssessmentId[] {
  if (!Array.isArray(raw) || raw.length === 0) return ['sensory', 'sentiment'];
  const list = raw
    .map((s) => String(s).trim())
    .filter((id): id is AssessmentId => ASSESSMENT_IDS.includes(id as AssessmentId));
  return list.length > 0 ? list : ['sensory', 'sentiment'];
}

export async function generateRandomPreviewResponses(
  prisma: PrismaClient,
  assessments: AssessmentId[]
): Promise<{
  sensory: Record<string, number>;
  sentiment: Record<string, number>;
  standardized: Record<string, Record<string, number>>;
}> {
  const sensory: Record<string, number> = {};
  if (includesAssessment(assessments, 'sensory')) {
    for (let guard = 0; guard < 500; guard++) {
      const { unanswered: queue } = await getSensoryUnansweredQueue(prisma, assessments, sensory, []);
      if (queue.length === 0) break;
      const q = queue[0];
      const allowNa = q.allowNotApplicable;
      const roll = Math.random();
      const v = allowNa && roll < 0.12 ? 6 : Math.floor(Math.random() * 5) + 1;
      sensory[q.id] = v;
    }
  }

  const sentiment: Record<string, number> = {};
  if (includesAssessment(assessments, 'sentiment')) {
    const moodQs = await prisma.moodQuestion.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' },
    });
    for (const mq of moodQs) {
      const scale = JSON.parse(mq.scaleLabels || '[]') as string[];
      const max = Math.max(1, scale.length);
      sentiment[mq.id] = Math.floor(Math.random() * max) + 1;
    }
  }

  const standardized: Record<string, Record<string, number>> = {};
  for (const aid of PREVIEW_STANDARDIZED_IDS) {
    if (!includesAssessment(assessments, aid)) continue;
    const qs = getQuestionsForAssessment(aid);
    const row: Record<string, number> = {};
    for (const q of qs) {
      row[q.id] = Math.floor(Math.random() * (q.max - q.min + 1)) + q.min;
    }
    standardized[aid] = row;
  }

  return { sensory, sentiment, standardized };
}

async function resolveSentimentForScoring(
  prisma: PrismaClient,
  raw: Record<string, unknown> | undefined
): Promise<{ moodDepression: number; moodInterest: number; moodOverall: number } | null> {
  if (!raw || typeof raw !== 'object') return null;
  if (
    typeof raw.moodDepression === 'number' &&
    typeof raw.moodInterest === 'number' &&
    typeof raw.moodOverall === 'number'
  ) {
    return {
      moodDepression: raw.moodDepression,
      moodInterest: raw.moodInterest,
      moodOverall: raw.moodOverall,
    };
  }
  const moodQuestions = await prisma.moodQuestion.findMany({
    where: { isActive: true, scoringKey: { not: null } },
  });
  const byKey: Record<string, number> = {};
  for (const q of moodQuestions) {
    if (q.scoringKey && typeof raw[q.id] === 'number') {
      byKey[q.scoringKey] = raw[q.id] as number;
    }
  }
  if (
    typeof byKey.moodDepression === 'number' &&
    typeof byKey.moodInterest === 'number' &&
    typeof byKey.moodOverall === 'number'
  ) {
    return {
      moodDepression: byKey.moodDepression,
      moodInterest: byKey.moodInterest,
      moodOverall: byKey.moodOverall,
    };
  }
  return null;
}

export async function computeAdminReportPreview(
  prisma: PrismaClient,
  body: {
    assessments?: unknown;
    randomize?: unknown;
    responses?: {
      sensory?: Record<string, number>;
      sentiment?: Record<string, unknown>;
      standardized?: Record<string, Record<string, number>>;
    };
  }
): Promise<{
  patientName: string;
  createdAt: string;
  scores: ReturnType<typeof calculateScores>;
  sentimentScores: ReturnType<typeof calculateSentiment> | null;
  additionalScores: ReturnType<typeof scoreStandardizedAssessments> | null;
  recommendations: ReturnType<typeof generateReportRecommendations>;
  therapistNotes: unknown[];
  followUpResponses: unknown[];
  assessmentsIncluded: AssessmentId[];
  questionnaireCompletedAt: string | null;
  responseEvidence: Awaited<ReturnType<typeof buildReportResponseEvidence>>;
  integrationInsights: Awaited<ReturnType<typeof gatherReportIntegrationInsights>>;
  auditMeta: {
    questionnaireSchemaVersion: string;
    apiVersion: string;
    batteryFingerprint: string;
    questionnaireResponseId: string;
  };
}> {
  const assessments = normalizeAssessments(body.assessments);
  const randomize = body.randomize === true;
  const clinicalStyle = normalizeClinicalStyle(
    (await prisma.systemSettings.findUnique({ where: { key: 'clinical_style' } }))?.value
  );

  let sensory: Record<string, number> = { ...(body.responses?.sensory || {}) };
  let sentimentObj: Record<string, unknown> = { ...(body.responses?.sentiment || {}) };
  let standardizedResponses: Record<string, Record<string, number>> = {
    ...(body.responses?.standardized || {}),
  };

  if (randomize) {
    const gen = await generateRandomPreviewResponses(prisma, assessments);
    sensory = gen.sensory;
    sentimentObj = gen.sentiment;
    standardizedResponses = gen.standardized;
  }

  const questionById = new Map<string, Question>();
  if (includesAssessment(assessments, 'sensory')) {
    const requiredIds = await getRequiredSensoryQuestionIds(prisma, assessments, sensory);
    const uniq = [...new Set(requiredIds)];
    const dbQs = await prisma.question.findMany({ where: { id: { in: uniq } } });
    for (const q of dbQs) questionById.set(q.id, q);

    for (const id of uniq) {
      const v = sensory[id];
      if (typeof v !== 'number') {
        throw new Error(`Missing sensory answer for question ${id}`);
      }
      const qRow = questionById.get(id);
      if (!qRow) throw new Error(`Unknown sensory question ${id}`);
      if (v === 6) {
        if (!qRow.allowNotApplicable) {
          throw new Error(`Question ${id} does not allow Not Applicable (6)`);
        }
      } else if (v < 1 || v > 5) {
        throw new Error(`Invalid sensory value for ${id}: must be 1–5 or 6 (N/A)`);
      }
    }
  }

  if (includesAssessment(assessments, 'sentiment')) {
    const resolved = await resolveSentimentForScoring(prisma, sentimentObj);
    if (!resolved) {
      throw new Error('Mood (sentiment) section requires all three scoring items, or use randomize');
    }
    const { moodDepression, moodInterest, moodOverall } = resolved;
    if (moodDepression < 1 || moodDepression > 4 || moodInterest < 1 || moodInterest > 4) {
      throw new Error('Mood depression/interest must be between 1 and 4');
    }
    if (moodOverall < 1 || moodOverall > 5) {
      throw new Error('Overall mood must be between 1 and 5');
    }
  }

  const requiredStd = PREVIEW_STANDARDIZED_IDS.filter((id) => includesAssessment(assessments, id));
  for (const aid of requiredStd) {
    const stdQs = getQuestionsForAssessment(aid);
    const answers = standardizedResponses[aid];
    if (!answers) {
      throw new Error(`Missing responses for ${aid.toUpperCase()}`);
    }
    for (const q of stdQs) {
      const v = answers[q.id];
      if (typeof v !== 'number' || v < q.min || v > q.max) {
        throw new Error(`Invalid or missing answer for ${aid} item ${q.id}`);
      }
    }
  }

  const withResponses =
    includesAssessment(assessments, 'sensory') && questionById.size > 0
      ? [...questionById.values()].map((row) => ({
          id: row.id,
          category: row.category,
          scoringType: row.scoringType,
          weight: row.weight,
          reverseScoring: row.reverseScoring,
          response: sensory[row.id],
        }))
      : [];

  const scores = calculateScores(withResponses);

  let sentimentScores: ReturnType<typeof calculateSentiment> | null = null;
  let sentimentResponsesJson: string | null = null;
  if (includesAssessment(assessments, 'sentiment')) {
    const keys = Object.keys(sentimentObj);
    if (keys.some((k) => k !== 'moodDepression' && k !== 'moodInterest' && k !== 'moodOverall')) {
      sentimentResponsesJson = JSON.stringify(sentimentObj);
    } else {
      const moodRows = await prisma.moodQuestion.findMany({
        where: { isActive: true, scoringKey: { not: null } },
      });
      const byId: Record<string, number> = {};
      for (const mq of moodRows) {
        if (mq.scoringKey === 'moodDepression' && typeof sentimentObj.moodDepression === 'number') {
          byId[mq.id] = sentimentObj.moodDepression as number;
        }
        if (mq.scoringKey === 'moodInterest' && typeof sentimentObj.moodInterest === 'number') {
          byId[mq.id] = sentimentObj.moodInterest as number;
        }
        if (mq.scoringKey === 'moodOverall' && typeof sentimentObj.moodOverall === 'number') {
          byId[mq.id] = sentimentObj.moodOverall as number;
        }
      }
      if (Object.keys(byId).length > 0) sentimentResponsesJson = JSON.stringify(byId);
      else sentimentResponsesJson = JSON.stringify(sentimentObj);
    }
    const resolved = await resolveSentimentForScoring(prisma, sentimentObj);
    if (resolved) {
      sentimentScores = calculateSentiment(resolved);
    }
  }

  const additionalScores = scoreStandardizedAssessments(assessments, standardizedResponses);
  const categoriesForCorrelation = scores.categories
    ? Object.fromEntries(
        Object.entries(scores.categories).map(([k, v]) => [
          k,
          {
            seekingNormalized: v.seekingNormalized,
            avoidanceNormalized: v.avoidanceNormalized,
            interpretation: v.interpretation,
          },
        ])
      )
    : undefined;
  const correlation = computeSensoryMentalHealthCorrelation(
    scores.sensoryQuadrants,
    additionalScores,
    categoriesForCorrelation
  );
  if (correlation) additionalScores.sensoryMentalHealthCorrelation = correlation;

  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores, clinicalStyle);

  const now = new Date();
  const fakeRows: (QuestionResponse & { question: Question })[] = [];
  if (includesAssessment(assessments, 'sensory')) {
    for (const row of questionById.values()) {
      fakeRows.push({
        id: `preview-${row.id}`,
        questionnaireResponseId: 'admin-preview',
        questionId: row.id,
        response: sensory[row.id],
        followUpText: null,
        createdAt: now,
        question: row,
      });
    }
  }

  const standardizedResponsesJson =
    Object.keys(standardizedResponses).length > 0 ? JSON.stringify(standardizedResponses) : null;

  const responseEvidence = await buildReportResponseEvidence(prisma, {
    sentimentResponsesJson,
    standardizedResponsesJson,
    questionResponses: fakeRows,
  });

  const integrationInsights = await gatherReportIntegrationInsights({
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    standardizedResponses:
      Object.keys(standardizedResponses).length > 0 ? standardizedResponses : null,
    assessmentsIncluded: assessments,
  });

  return {
    patientName: randomize ? 'Sample Patient (random preview)' : 'Sample Patient (preview)',
    createdAt: now.toISOString(),
    scores,
    sentimentScores,
    additionalScores: Object.keys(additionalScores).length > 0 ? additionalScores : null,
    recommendations,
    therapistNotes: [],
    followUpResponses: [],
    assessmentsIncluded: assessments,
    questionnaireCompletedAt: now.toISOString(),
    responseEvidence,
    integrationInsights,
    auditMeta: {
      questionnaireSchemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
      apiVersion: process.env.npm_package_version || '1.0.0',
      batteryFingerprint: batteryFingerprint(assessments),
      questionnaireResponseId: randomize ? 'preview-random' : 'preview-custom',
    },
  };
}

export async function buildWizardState(
  prisma: PrismaClient,
  assessmentsRaw: unknown,
  answeredMap: Record<string, number>,
  deferredSensoryQuestionIds: string[] = []
): Promise<{
  assessments: AssessmentId[];
  sectionOrder: AssessmentId[];
  sensoryUnanswered: Question[];
  /** Parent/subs in flow order for current branching (answered and unanswered). */
  sensoryFlowOrderIds: string[];
  sensoryAnswered: { questionId: string; response: number }[];
  sentimentQuestions: {
    id: string;
    questionText: string;
    scale: string[];
    min: number;
    max: number;
    scoringKey: string | null;
  }[] | null;
  standardizedQuestions: Record<
    string,
    { id: string; questionText: string; scale: string[]; min: number; max: number }[]
  >;
}> {
  const assessments = normalizeAssessments(assessmentsRaw);
  const sectionOrder = await loadPreviewSectionOrder(prisma, assessments);
  const { unanswered: sensoryUnanswered, flowOrderIds: sensoryFlowOrderIds } = await getSensoryUnansweredQueue(
    prisma,
    assessments,
    answeredMap,
    deferredSensoryQuestionIds
  );
  const sentimentQuestions = includesAssessment(assessments, 'sentiment')
    ? (
        await prisma.moodQuestion.findMany({
          where: { isActive: true },
          orderBy: { orderIndex: 'asc' },
        })
      ).map((q) => {
        const scale = JSON.parse(q.scaleLabels || '[]') as string[];
        return {
          id: q.id,
          questionText: q.questionText,
          scale,
          min: 1,
          max: scale.length,
          scoringKey: q.scoringKey,
        };
      })
    : null;

  const standardizedQuestions: Record<
    string,
    { id: string; questionText: string; scale: string[]; min: number; max: number }[]
  > = {};
  for (const aid of PREVIEW_STANDARDIZED_IDS) {
    if (includesAssessment(assessments, aid)) {
      standardizedQuestions[aid] = getQuestionsForAssessment(aid);
    }
  }

  const sensoryAnswered = Object.entries(answeredMap).map(([questionId, response]) => ({
    questionId,
    response,
  }));

  return {
    assessments,
    sectionOrder,
    sensoryUnanswered,
    sensoryFlowOrderIds,
    sensoryAnswered,
    sentimentQuestions,
    standardizedQuestions:
      Object.keys(standardizedQuestions).length > 0 ? standardizedQuestions : {},
  };
}
