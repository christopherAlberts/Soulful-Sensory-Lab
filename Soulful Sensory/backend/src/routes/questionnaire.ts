import { Router } from 'express';
import { PrismaClient, SensoryCategory, ScoringType } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { calculateScores } from '../services/scoring';
import { calculateSentiment } from '../services/sentiment';
import { scoreStandardizedAssessments, computeSensoryMentalHealthCorrelation } from '../services/assessmentScoring';
import { parseAssessmentsJson, includesAssessment, parseSectionOrderJson } from '../config/assessments';
import { getQuestionsForAssessment } from '../config/standardizedAssessments';

const STANDARDIZED_IDS = ['phq9', 'gad7', 'pss4', 'who5', 'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10', 'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'gsq30', 'aasp', 'spm2', 'hsps', 'intero', 'burnout', 'asrs', 'tas20', 'ders16', 'minispin', 'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10', 'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang', 'cesd20', 'tipi', 'pcptsd5', 'audit10', 'minipip20', 'phq15', 'pss10'] as const;
const SENSORY_CATEGORIES = Object.values(SensoryCategory);
const SCORING_TYPES = Object.values(ScoringType);

const router = Router();
const prisma = new PrismaClient();

function parseImageChoiceOptions(raw: string | null): {
  label: string;
  imageUrl: string;
  score?: number;
  meaning?: string;
  category?: SensoryCategory;
  scoringType?: ScoringType;
}[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => (row && typeof row === 'object' ? row as Record<string, unknown> : null))
      .filter((row): row is Record<string, unknown> => !!row && typeof row.label === 'string' && typeof row.imageUrl === 'string')
      .map((row) => {
        const rawScore = typeof row.score === 'number' ? row.score : Number(row.score);
        const category = typeof row.category === 'string' && SENSORY_CATEGORIES.includes(row.category as SensoryCategory)
          ? (row.category as SensoryCategory)
          : undefined;
        const scoringType = typeof row.scoringType === 'string' && SCORING_TYPES.includes(row.scoringType as ScoringType)
          ? (row.scoringType as ScoringType)
          : undefined;
        return {
          label: String(row.label),
          imageUrl: String(row.imageUrl),
          score: Number.isFinite(rawScore) ? rawScore : undefined,
          meaning: typeof row.meaning === 'string' ? row.meaning : undefined,
          category,
          scoringType,
        };
      })
      .filter((row) => row.label.trim().length > 0);
  } catch {
    return [];
  }
}

function parseStringOptions(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { options?: unknown }).options)) {
      return (parsed as { options: unknown[] }).options
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

function parseSliderConfig(raw: string | null): { min: number; max: number; step: number } {
  if (!raw) return { min: 0, max: 10, step: 1 };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { min: 0, max: 10, step: 1 };
    }
    const rec = parsed as Record<string, unknown>;
    const min = typeof rec.min === 'number' ? rec.min : Number(rec.min);
    const max = typeof rec.max === 'number' ? rec.max : Number(rec.max);
    const step = typeof rec.step === 'number' ? rec.step : Number(rec.step);
    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) ? max : 10;
    const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
    if (safeMax <= safeMin) return { min: 0, max: 10, step: 1 };
    return { min: safeMin, max: safeMax, step: safeStep };
  } catch {
    return { min: 0, max: 10, step: 1 };
  }
}

function isStepAligned(value: number, min: number, step: number): boolean {
  const ratio = (value - min) / step;
  return Math.abs(ratio - Math.round(ratio)) < 1e-9;
}

function normalizeToLikert5(value: number, min: number, max: number): number {
  if (max <= min) return 3;
  const ratio = (value - min) / (max - min);
  const scaled = 1 + ratio * 4;
  return Math.max(1, Math.min(5, Math.round(scaled)));
}

router.get('/:responseId', authenticate, async (req, res) => {
  const { responseId } = req.params;

  const response = await prisma.questionnaireResponse.findFirst({
    where: {
      id: responseId,
      userId: req.user!.userId,
    },
    include: {
      questionResponses: { include: { question: true } },
      accessCode: true,
    },
  });

  if (!response) {
    return res.status(404).json({ error: 'Questionnaire not found' });
  }

  const assessments = parseAssessmentsJson(response.assessmentsJson);
  const includeSentiment = includesAssessment(assessments, 'sentiment');

  if (response.completedAt) {
    return res.json({
      completed: true,
      responses: response.questionResponses,
      completedAt: response.completedAt,
      assessments,
    });
  }

  const questions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: null },
    orderBy: { orderIndex: 'asc' },
  });

  const subQuestions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: { not: null } },
    orderBy: [{ parentQuestionId: 'asc' }, { orderIndex: 'asc' }],
  });

  const answeredMap = Object.fromEntries(
    response.questionResponses.map((r) => [r.questionId, r.response])
  );

  function passesBranching(q: { showIfQuestionId: string | null; showIfOperator: string | null; showIfValue: number | null }) {
    if (!q.showIfQuestionId || q.showIfValue == null) return true;
    const trigger = answeredMap[q.showIfQuestionId];
    if (trigger === undefined) return false;
    switch (q.showIfOperator) {
      case 'gte': return trigger >= q.showIfValue;
      case 'lte': return trigger <= q.showIfValue;
      case 'eq': return trigger === q.showIfValue;
      case 'neq': return trigger !== q.showIfValue;
      default: return true;
    }
  }

  const includeSensory = includesAssessment(assessments, 'sensory');
  const allQuestions: typeof questions = [];
  if (includeSensory) {
    for (const q of questions) {
      if (!passesBranching(q)) continue;
      allQuestions.push(q);
      const subs = subQuestions.filter((s) => s.parentQuestionId === q.id);
      for (const sub of subs) allQuestions.push(sub);
    }
  }

  const unanswered = allQuestions.filter((q) => !(q.id in answeredMap));

  const moodQuestions = includeSentiment
    ? (await prisma.moodQuestion.findMany({
        where: { isActive: true },
        orderBy: { orderIndex: 'asc' },
      })).map((q) => {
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

  const standardizedQuestions: Record<string, { id: string; questionText: string; scale: string[]; min: number; max: number }[]> = {};
  for (const aid of STANDARDIZED_IDS) {
    if (includesAssessment(assessments, aid)) {
      standardizedQuestions[aid] = getQuestionsForAssessment(aid);
    }
  }

  let standardizedAnswers: Record<string, Record<string, number>> = {};
  if (response.standardizedResponsesJson) {
    try {
      standardizedAnswers = JSON.parse(response.standardizedResponsesJson);
    } catch { /* ignore */ }
  }

  const sectionOrder = parseSectionOrderJson(response.sectionOrderJson, assessments);

  res.json({
    completed: false,
    questions: unanswered,
    answered: response.questionResponses,
    assessments,
    sectionOrder,
    sentimentQuestions: moodQuestions,
    standardizedQuestions: Object.keys(standardizedQuestions).length > 0 ? standardizedQuestions : undefined,
    standardizedAnswers: Object.keys(standardizedAnswers).length > 0 ? standardizedAnswers : undefined,
  });
});

router.post('/:responseId/answer', authenticate, async (req, res) => {
  const { responseId } = req.params;
  const { questionId, response: value, followUpText } = req.body;

  const qr = await prisma.questionnaireResponse.findFirst({
    where: {
      id: responseId,
      userId: req.user!.userId,
    },
  });

  if (!qr) {
    return res.status(404).json({ error: 'Questionnaire not found' });
  }

  if (qr.completedAt) {
    return res.status(400).json({ error: 'Questionnaire already completed' });
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId, isActive: true },
  });

  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const scaleType = question.scaleType || 'Likert';
  let normalizedResponse = Number(value);
  let normalizedFollowUpText: string | null = followUpText ? String(followUpText).trim() : null;

  if (scaleType === 'FreeText') {
    if (!normalizedFollowUpText) {
      return res.status(400).json({ error: 'This question requires a typed answer' });
    }
    normalizedResponse = 1;
  } else if (scaleType === 'ImageChoice') {
    const options = parseImageChoiceOptions(question.scaleLabels);
    if (options.length < 2) {
      return res.status(400).json({ error: 'Image choice question is misconfigured (needs at least 2 options)' });
    }
    if (!Number.isInteger(normalizedResponse) || normalizedResponse < 1 || normalizedResponse > options.length) {
      return res.status(400).json({ error: `Response must be between 1 and ${options.length}` });
    }
    normalizedFollowUpText = null;
  } else if (scaleType === 'YesNo') {
    if (!Number.isInteger(normalizedResponse) || (normalizedResponse !== 1 && normalizedResponse !== 5)) {
      return res.status(400).json({ error: 'Response must be 1 (No) or 5 (Yes)' });
    }
    normalizedFollowUpText = null;
  } else if (scaleType === 'SingleChoice') {
    const options = parseStringOptions(question.scaleLabels);
    if (options.length < 2) {
      return res.status(400).json({ error: 'Single choice question is misconfigured (needs at least 2 options)' });
    }
    if (!Number.isInteger(normalizedResponse) || normalizedResponse < 1 || normalizedResponse > options.length) {
      return res.status(400).json({ error: `Response must be between 1 and ${options.length}` });
    }
    normalizedFollowUpText = null;
  } else if (scaleType === 'MultiSelect') {
    const options = parseStringOptions(question.scaleLabels);
    if (options.length < 2) {
      return res.status(400).json({ error: 'Multi-select question is misconfigured (needs at least 2 options)' });
    }
    let selectedIndices: number[] = [];
    try {
      const parsed = normalizedFollowUpText ? JSON.parse(normalizedFollowUpText) as unknown : null;
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { selected?: unknown }).selected)) {
        selectedIndices = (parsed as { selected: unknown[] }).selected
          .map((v) => Number(v))
          .filter((v) => Number.isInteger(v) && v >= 1 && v <= options.length);
      }
    } catch {
      selectedIndices = [];
    }
    const unique = Array.from(new Set(selectedIndices));
    if (unique.length === 0) {
      return res.status(400).json({ error: 'Choose at least one option' });
    }
    normalizedResponse = unique.length;
    normalizedFollowUpText = JSON.stringify({ selected: unique });
  } else if (scaleType === 'NumericSlider') {
    const config = parseSliderConfig(question.scaleLabels);
    if (!Number.isInteger(normalizedResponse)) {
      return res.status(400).json({ error: 'Response must be a whole number' });
    }
    if (normalizedResponse < config.min || normalizedResponse > config.max) {
      return res.status(400).json({ error: `Response must be between ${config.min} and ${config.max}` });
    }
    if (!isStepAligned(normalizedResponse, config.min, config.step)) {
      return res.status(400).json({ error: `Response must match step increments of ${config.step}` });
    }
    normalizedFollowUpText = null;
  } else if (scaleType === 'Ranking') {
    const options = parseStringOptions(question.scaleLabels);
    if (options.length < 2) {
      return res.status(400).json({ error: 'Ranking question is misconfigured (needs at least 2 options)' });
    }
    let ranking: number[] = [];
    try {
      const parsed = normalizedFollowUpText ? JSON.parse(normalizedFollowUpText) as unknown : null;
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { ranking?: unknown }).ranking)) {
        ranking = (parsed as { ranking: unknown[] }).ranking
          .map((v) => Number(v))
          .filter((v) => Number.isInteger(v) && v >= 1 && v <= options.length);
      }
    } catch {
      ranking = [];
    }
    const unique = Array.from(new Set(ranking));
    if (unique.length !== options.length) {
      return res.status(400).json({ error: 'Please rank all options exactly once' });
    }
    normalizedResponse = unique[0];
    normalizedFollowUpText = JSON.stringify({ ranking: unique });
  } else {
    if (normalizedResponse < 1 || normalizedResponse > 6) {
      return res.status(400).json({ error: 'Response must be 1-5 (or 6 for Not Applicable)' });
    }
    if (normalizedResponse === 6 && !question.allowNotApplicable) {
      return res.status(400).json({ error: 'Not applicable is not enabled for this question' });
    }
    normalizedFollowUpText = followUpText ? String(followUpText).trim() : null;
  }

  await prisma.questionResponse.upsert({
    where: {
      questionnaireResponseId_questionId: {
        questionnaireResponseId: responseId,
        questionId,
      },
    },
    create: {
      questionnaireResponseId: responseId,
      questionId,
      response: normalizedResponse,
      followUpText: normalizedFollowUpText,
    },
    update: { response: normalizedResponse, followUpText: normalizedFollowUpText },
  });

  res.json({ success: true });
});

router.post('/:responseId/sentiment', authenticate, async (req, res) => {
  const { responseId } = req.params;
  const { moodDepression, moodInterest, moodOverall } = req.body;

  if (
    typeof moodDepression !== 'number' || moodDepression < 1 || moodDepression > 4 ||
    typeof moodInterest !== 'number' || moodInterest < 1 || moodInterest > 4 ||
    typeof moodOverall !== 'number' || moodOverall < 1 || moodOverall > 5
  ) {
    return res.status(400).json({ error: 'Invalid sentiment values. moodDepression/moodInterest: 1-4, moodOverall: 1-5' });
  }

  const qr = await prisma.questionnaireResponse.findFirst({
    where: {
      id: responseId,
      userId: req.user!.userId,
    },
  });

  if (!qr) {
    return res.status(404).json({ error: 'Questionnaire not found' });
  }

  if (qr.completedAt) {
    return res.status(400).json({ error: 'Questionnaire already completed' });
  }

  const assessments = parseAssessmentsJson(qr.assessmentsJson);
  if (!includesAssessment(assessments, 'sentiment')) {
    return res.status(400).json({ error: 'Sentiment section not included for this questionnaire' });
  }

  const sentimentResponses = { moodDepression, moodInterest, moodOverall };
  await prisma.questionnaireResponse.update({
    where: { id: responseId },
    data: { sentimentResponsesJson: JSON.stringify(sentimentResponses) },
  });

  res.json({ success: true });
});

router.post('/:responseId/standardized', authenticate, async (req, res) => {
  const { responseId } = req.params;
  const { assessmentId, responses } = req.body;

  if (!assessmentId || typeof assessmentId !== 'string' || !STANDARDIZED_IDS.includes(assessmentId as (typeof STANDARDIZED_IDS)[number])) {
    return res.status(400).json({ error: `Invalid assessmentId. Must be one of: ${STANDARDIZED_IDS.join(', ')}` });
  }
  if (!responses || typeof responses !== 'object' || Array.isArray(responses)) {
    return res.status(400).json({ error: 'responses must be an object mapping question ids to numbers' });
  }

  const qr = await prisma.questionnaireResponse.findFirst({
    where: { id: responseId, userId: req.user!.userId },
  });
  if (!qr) return res.status(404).json({ error: 'Questionnaire not found' });
  if (qr.completedAt) return res.status(400).json({ error: 'Questionnaire already completed' });

  const assessments = parseAssessmentsJson(qr.assessmentsJson);
  if (!includesAssessment(assessments, assessmentId as (typeof STANDARDIZED_IDS)[number])) {
    return res.status(400).json({ error: `Assessment ${assessmentId} not included for this questionnaire` });
  }

  const questions = getQuestionsForAssessment(assessmentId);
  for (const q of questions) {
    const v = responses[q.id];
    if (typeof v !== 'number' || v < q.min || v > q.max) {
      return res.status(400).json({ error: `Invalid response for ${q.id}: must be ${q.min}-${q.max}` });
    }
  }

  let existing: Record<string, Record<string, number>> = {};
  if (qr.standardizedResponsesJson) {
    try {
      existing = JSON.parse(qr.standardizedResponsesJson);
    } catch { /* ignore */ }
  }
  existing[assessmentId] = responses as Record<string, number>;
  await prisma.questionnaireResponse.update({
    where: { id: responseId },
    data: { standardizedResponsesJson: JSON.stringify(existing) },
  });

  res.json({ success: true });
});

router.post('/:responseId/complete', authenticate, async (req, res) => {
  const { responseId } = req.params;
  const { sentiment: sentimentFromBody, standardized: standardizedFromBody, feedback: feedbackFromBody } = req.body;

  const qr = await prisma.questionnaireResponse.findFirst({
    where: {
      id: responseId,
      userId: req.user!.userId,
    },
    include: {
      questionResponses: { include: { question: true } },
      accessCode: true,
      user: true,
    },
  });

  if (!qr) {
    return res.status(404).json({ error: 'Questionnaire not found' });
  }

  if (qr.completedAt) {
    return res.status(400).json({ error: 'Already completed' });
  }

  const questions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: null },
    orderBy: { orderIndex: 'asc' },
  });

  const subQuestions = await prisma.question.findMany({
    where: { isActive: true, parentQuestionId: { not: null } },
  });

  const answeredMap = Object.fromEntries(
    qr.questionResponses.map((r) => [r.questionId, r.response])
  );

  function passesBranching(q: { showIfQuestionId: string | null; showIfOperator: string | null; showIfValue: number | null }) {
    if (!q.showIfQuestionId || q.showIfValue == null) return true;
    const trigger = answeredMap[q.showIfQuestionId];
    if (trigger === undefined) return false;
    switch (q.showIfOperator) {
      case 'gte': return trigger >= q.showIfValue;
      case 'lte': return trigger <= q.showIfValue;
      case 'eq': return trigger === q.showIfValue;
      case 'neq': return trigger !== q.showIfValue;
      default: return true;
    }
  }

  const assessments = parseAssessmentsJson(qr.assessmentsJson);
  const includeSensoryInComplete = includesAssessment(assessments, 'sensory');

  const required: string[] = [];
  if (includeSensoryInComplete) {
    for (const q of questions) {
      if (!passesBranching(q)) continue;
      required.push(q.id);
      subQuestions.filter((s) => s.parentQuestionId === q.id).forEach((s) => required.push(s.id));
    }
  }

  const answeredIds = new Set(qr.questionResponses.map((r) => r.questionId));
  const allAnswered = required.every((id) => answeredIds.has(id));

  if (!allAnswered) {
    return res.status(400).json({
      error: 'All questions must be answered before completing',
      answered: qr.questionResponses.length,
      total: required.length,
    });
  }
  const requiredStandardized = STANDARDIZED_IDS.filter((id) => includesAssessment(assessments, id));
  let standardizedResponses: Record<string, Record<string, number>> = standardizedFromBody || {};
  if (qr.standardizedResponsesJson) {
    try {
      standardizedResponses = { ...JSON.parse(qr.standardizedResponsesJson), ...standardizedResponses };
    } catch { /* ignore */ }
  }
  for (const aid of requiredStandardized) {
    const stdQuestions = getQuestionsForAssessment(aid);
    const answers = standardizedResponses[aid];
    if (!answers) {
      return res.status(400).json({ error: `Please complete the ${aid.toUpperCase()} assessment before finishing` });
    }
    for (const q of stdQuestions) {
      const v = answers[q.id];
      if (typeof v !== 'number' || v < q.min || v > q.max) {
        return res.status(400).json({ error: `Please answer all ${aid.toUpperCase()} questions` });
      }
    }
  }

  const withResponses = qr.questionResponses
    .map((row) => {
      const scaleType = row.question.scaleType || 'Likert';
      if (scaleType === 'FreeText') return null;
      if (scaleType === 'ImageChoice') {
        const options = parseImageChoiceOptions(row.question.scaleLabels);
        const selected = options[row.response - 1];
        const mapped =
          selected && typeof selected.score === 'number'
            ? Math.max(1, Math.min(5, Math.round(selected.score)))
            : Math.max(1, Math.min(5, Math.round(row.response)));
        return {
          id: row.question.id,
          category: selected?.category || row.question.category,
          scoringType: selected?.scoringType || row.question.scoringType,
          weight: row.question.weight,
          reverseScoring: row.question.reverseScoring,
          response: mapped,
        };
      }
      if (scaleType === 'YesNo') {
        const mapped = row.response >= 3 ? 5 : 1;
        return {
          id: row.question.id,
          category: row.question.category,
          scoringType: row.question.scoringType,
          weight: row.question.weight,
          reverseScoring: row.question.reverseScoring,
          response: mapped,
        };
      }
      if (scaleType === 'NumericSlider') {
        const slider = parseSliderConfig(row.question.scaleLabels);
        const mapped = normalizeToLikert5(row.response, slider.min, slider.max);
        return {
          id: row.question.id,
          category: row.question.category,
          scoringType: row.question.scoringType,
          weight: row.question.weight,
          reverseScoring: row.question.reverseScoring,
          response: mapped,
        };
      }
      if (scaleType !== 'Likert') return null;
      return {
        id: row.question.id,
        category: row.question.category,
        scoringType: row.question.scoringType,
        weight: row.question.weight,
        reverseScoring: row.question.reverseScoring,
        response: row.response,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const scores = calculateScores(withResponses);

  let completionFeedbackJson: string | undefined;
  if (feedbackFromBody && typeof feedbackFromBody === 'object' && !Array.isArray(feedbackFromBody)) {
    const note =
      typeof feedbackFromBody.note === 'string' ? feedbackFromBody.note.trim().slice(0, 4000) : '';
    const confusingSection =
      typeof feedbackFromBody.confusingSection === 'string'
        ? feedbackFromBody.confusingSection.trim().slice(0, 500)
        : '';
    if (note || confusingSection) {
      completionFeedbackJson = JSON.stringify({
        ...(note ? { note } : {}),
        ...(confusingSection ? { confusingSection } : {}),
        submittedAt: new Date().toISOString(),
      });
    }
  }

  await prisma.$transaction([
    prisma.questionnaireResponse.update({
      where: { id: responseId },
      data: {
        completedAt: new Date(),
        ...(completionFeedbackJson ? { completionFeedbackJson } : {}),
      },
    }),
    prisma.accessCode.update({
      where: { id: qr.accessCodeId },
      data: { usedAt: new Date() },
    }),
  ]);

  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: qr.userId },
  });

  if (!patientProfile) {
    return res.status(500).json({ error: 'Patient profile not found' });
  }

  let sentimentScoresJson: string | null = null;
  if (includesAssessment(assessments, 'sentiment')) {
    let sentimentResponses: { moodDepression?: number; moodInterest?: number; moodOverall?: number } | null = null;
    const rawSentiment = sentimentFromBody || (qr.sentimentResponsesJson ? (() => { try { return JSON.parse(qr.sentimentResponsesJson!); } catch { return null; } })() : null);
    if (rawSentiment && typeof rawSentiment.moodDepression === 'number' && typeof rawSentiment.moodInterest === 'number' && typeof rawSentiment.moodOverall === 'number') {
      sentimentResponses = rawSentiment;
    } else if (rawSentiment && typeof rawSentiment === 'object' && !Array.isArray(rawSentiment)) {
      const moodQuestions = await prisma.moodQuestion.findMany({
        where: { isActive: true, scoringKey: { not: null } },
      });
      const byKey: Record<string, number> = {};
      for (const q of moodQuestions) {
        if (q.scoringKey && typeof rawSentiment[q.id] === 'number') {
          byKey[q.scoringKey] = rawSentiment[q.id];
        }
      }
      if (Object.keys(byKey).length > 0) {
        sentimentResponses = {
          moodDepression: byKey.moodDepression,
          moodInterest: byKey.moodInterest,
          moodOverall: byKey.moodOverall,
        };
      }
    }
    if (sentimentResponses) {
      const sentimentResult = calculateSentiment(sentimentResponses);
      if (sentimentResult) {
        sentimentScoresJson = JSON.stringify(sentimentResult);
      }
    }
  }

  const additionalScores = scoreStandardizedAssessments(assessments, standardizedResponses);
  const categoriesForCorrelation = scores.categories
    ? Object.fromEntries(
        Object.entries(scores.categories).map(([k, v]) => [
          k,
          { seekingNormalized: v.seekingNormalized, avoidanceNormalized: v.avoidanceNormalized, interpretation: v.interpretation },
        ])
      )
    : undefined;
  const correlation = computeSensoryMentalHealthCorrelation(scores.sensoryQuadrants, additionalScores, categoriesForCorrelation);
  if (correlation) additionalScores.sensoryMentalHealthCorrelation = correlation;
  const additionalScoresJson = Object.keys(additionalScores).length > 0 ? JSON.stringify(additionalScores) : null;

  const report = await prisma.report.create({
    data: {
      patientProfileId: patientProfile.id,
      questionnaireResponseId: responseId,
      accessCodeId: qr.accessCodeId,
      scoresJson: JSON.stringify(scores),
      sentimentScoresJson,
      additionalScoresJson,
    },
  });

  res.json({
    success: true,
    reportId: report.id,
    scores,
  });
});

router.get('/active/:responseId', authenticate, async (req, res) => {
  const { responseId } = req.params;

  const response = await prisma.questionnaireResponse.findFirst({
    where: {
      id: responseId,
      userId: req.user!.userId,
    },
  });

  if (!response) {
    return res.status(404).json({ error: 'Not found' });
  }

  res.json({
    id: response.id,
    completed: !!response.completedAt,
    completedAt: response.completedAt,
  });
});

export { router as questionnaireRouter };
