import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

const SCORING_KEYS = ['moodDepression', 'moodInterest', 'moodOverall'] as const;

router.use(authenticate);
router.use(requireRole(Role.ADMIN));

router.get('/', async (_req, res) => {
  const questions = await prisma.moodQuestion.findMany({
    orderBy: { orderIndex: 'asc' },
  });
  res.json(
    questions.map((q) => ({
      ...q,
      scale: JSON.parse(q.scaleLabels || '[]') as string[],
    }))
  );
});

router.post('/', async (req, res) => {
  const { questionText, scaleLabels, scoringKey, orderIndex } = req.body;
  if (!questionText || !Array.isArray(scaleLabels) || scaleLabels.length === 0) {
    return res.status(400).json({ error: 'questionText and scaleLabels (array) required' });
  }
  const validKey =
    scoringKey && SCORING_KEYS.includes(scoringKey as (typeof SCORING_KEYS)[number]) ? scoringKey : null;
  const maxOrder = await prisma.moodQuestion
    .aggregate({ _max: { orderIndex: true } })
    .then((r) => r._max.orderIndex ?? -1);
  const question = await prisma.moodQuestion.create({
    data: {
      questionText,
      scaleLabels: JSON.stringify(scaleLabels),
      scoringKey: validKey,
      orderIndex: orderIndex ?? maxOrder + 1,
    },
  });
  res.status(201).json({
    ...question,
    scale: JSON.parse(question.scaleLabels) as string[],
  });
});

router.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const { questionText, scaleLabels, scoringKey, orderIndex, isActive } = req.body;
  const update: Record<string, unknown> = {};
  if (typeof questionText === 'string') update.questionText = questionText;
  if (Array.isArray(scaleLabels) && scaleLabels.length > 0) update.scaleLabels = JSON.stringify(scaleLabels);
  if (scoringKey !== undefined)
    update.scoringKey = scoringKey && SCORING_KEYS.includes(scoringKey) ? scoringKey : null;
  if (typeof orderIndex === 'number') update.orderIndex = orderIndex;
  if (typeof isActive === 'boolean') update.isActive = isActive;

  const question = await prisma.moodQuestion.update({
    where: { id },
    data: update,
  });
  res.json({
    ...question,
    scale: JSON.parse(question.scaleLabels) as string[],
  });
});

router.delete('/:id', async (req, res) => {
  await prisma.moodQuestion.delete({
    where: { id: req.params.id },
  });
  res.json({ success: true });
});

export { router as moodQuestionsRouter };
