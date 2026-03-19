import { Router } from 'express';
import { PrismaClient, SensoryCategory } from '@prisma/client';
import { authenticate } from '../middleware/auth';
import { calculateScores } from '../services/scoring';
const router = Router();
const prisma = new PrismaClient();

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

  if (response.completedAt) {
    return res.json({
      completed: true,
      responses: response.questionResponses,
      completedAt: response.completedAt,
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

  const allQuestions: typeof questions = [];
  for (const q of questions) {
    if (!passesBranching(q)) continue;
    allQuestions.push(q);
    const subs = subQuestions.filter((s) => s.parentQuestionId === q.id);
    for (const sub of subs) allQuestions.push(sub);
  }

  const unanswered = allQuestions.filter((q) => !answeredMap[q.id]);

  res.json({
    completed: false,
    questions: unanswered,
    answered: response.questionResponses,
  });
});

router.post('/:responseId/answer', authenticate, async (req, res) => {
  const { responseId } = req.params;
  const { questionId, response: value, followUpText } = req.body;

  if (value < 1 || value > 6) {
    return res.status(400).json({ error: 'Response must be 1-5 (or 6 for Not Applicable)' });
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

  const question = await prisma.question.findUnique({
    where: { id: questionId, isActive: true },
  });

  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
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
      response: value,
      followUpText: followUpText || null,
    },
    update: { response: value, followUpText: followUpText || null },
  });

  res.json({ success: true });
});

router.post('/:responseId/complete', authenticate, async (req, res) => {
  const { responseId } = req.params;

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

  const required: string[] = [];
  for (const q of questions) {
    if (!passesBranching(q)) continue;
    required.push(q.id);
    subQuestions.filter((s) => s.parentQuestionId === q.id).forEach((s) => required.push(s.id));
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

  const withResponses = qr.questionResponses.map((qr) => ({
    id: qr.question.id,
    category: qr.question.category,
    scoringType: qr.question.scoringType,
    weight: qr.question.weight,
    reverseScoring: qr.question.reverseScoring,
    response: qr.response,
  }));

  const scores = calculateScores(withResponses);

  await prisma.$transaction([
    prisma.questionnaireResponse.update({
      where: { id: responseId },
      data: { completedAt: new Date() },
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

  const report = await prisma.report.create({
    data: {
      patientProfileId: patientProfile.id,
      questionnaireResponseId: responseId,
      accessCodeId: qr.accessCodeId,
      scoresJson: JSON.stringify(scores),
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
