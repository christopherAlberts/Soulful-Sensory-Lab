import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { randomUUID } from 'crypto';

const router = Router();
const prisma = new PrismaClient();
const QUESTION_IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/pjpeg': '.jpg',
  'image/png': '.png',
  'image/x-png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const questionImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (QUESTION_IMAGE_MIME_EXT[file.mimetype]) return cb(null, true);
    cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed'));
  },
});

router.post('/image-upload', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  questionImageUpload.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Image upload failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    const ext = QUESTION_IMAGE_MIME_EXT[req.file.mimetype] || '.jpg';
    const uploadDir = path.join(process.cwd(), 'uploads', 'question-options');
    await fs.promises.mkdir(uploadDir, { recursive: true });
    const filename = `${Date.now()}-${randomUUID()}${ext}`;
    const fullPath = path.join(uploadDir, filename);
    await fs.promises.writeFile(fullPath, req.file.buffer);
    return res.status(201).json({ imageUrl: `/api/uploads/question-options/${filename}` });
  });
});

router.get('/', authenticate, async (_req, res) => {
  const questions = await prisma.question.findMany({
    where: { isActive: true },
    orderBy: { orderIndex: 'asc' },
  });
  res.json(questions);
});

router.get('/counts', authenticate, async (_req, res) => {
  const [sensoryCount, moodCount] = await Promise.all([
    prisma.question.count({ where: { isActive: true } }),
    prisma.moodQuestion.count({ where: { isActive: true } }),
  ]);
  res.json({ sensory: sensoryCount, mood: moodCount });
});

router.get('/all', authenticate, requireRole(Role.ADMIN), async (_req, res) => {
  const questions = await prisma.question.findMany({
    orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
  });
  res.json(questions);
});

router.post('/', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const {
    questionText, helpText, category, scoringType, weight, reverseScoring, orderIndex,
    scalePreset, scaleLabels, scaleType, allowNotApplicable, allowFollowUp,
    parentQuestionId, showIfQuestionId, showIfOperator, showIfValue,
  } = req.body;
  const question = await prisma.question.create({
    data: {
      questionText,
      helpText: helpText || null,
      category,
      scoringType,
      weight: weight ?? 1,
      reverseScoring: reverseScoring ?? false,
      orderIndex: orderIndex ?? 0,
      scaleType: scaleType ?? 'Likert',
      scalePreset: scalePreset ?? 'LIKERT',
      scaleLabels: scaleLabels || null,
      allowNotApplicable: allowNotApplicable ?? false,
      allowFollowUp: allowFollowUp ?? false,
      parentQuestionId: parentQuestionId || null,
      showIfQuestionId: showIfQuestionId || null,
      showIfOperator: showIfOperator || null,
      showIfValue: showIfValue != null ? showIfValue : null,
    },
  });
  res.status(201).json(question);
});

router.post('/reorder', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const { orderedIds } = req.body as { orderedIds: string[] };
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return res.status(400).json({ error: 'orderedIds must be a non-empty array' });
  }
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.question.update({
        where: { id },
        data: { orderIndex: index },
      })
    )
  );
  res.json({ success: true });
});

router.patch('/:id', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const {
    questionText, helpText, category, scoringType, weight, reverseScoring, isActive, orderIndex,
    scalePreset, scaleLabels, scaleType, allowNotApplicable, allowFollowUp,
    parentQuestionId, showIfQuestionId, showIfOperator, showIfValue,
  } = req.body;
  const question = await prisma.question.update({
    where: { id: req.params.id },
    data: {
      ...(questionText != null && { questionText }),
      ...(helpText !== undefined && { helpText: helpText || null }),
      ...(category != null && { category }),
      ...(scoringType != null && { scoringType }),
      ...(weight != null && { weight }),
      ...(reverseScoring != null && { reverseScoring }),
      ...(isActive != null && { isActive }),
      ...(orderIndex != null && { orderIndex }),
      ...(scaleType != null && { scaleType }),
      ...(scalePreset != null && { scalePreset }),
      ...(scaleLabels !== undefined && { scaleLabels: scaleLabels || null }),
      ...(allowNotApplicable !== undefined && { allowNotApplicable }),
      ...(allowFollowUp !== undefined && { allowFollowUp }),
      ...(parentQuestionId !== undefined && { parentQuestionId: parentQuestionId || null }),
      ...(showIfQuestionId !== undefined && { showIfQuestionId: showIfQuestionId || null }),
      ...(showIfOperator !== undefined && { showIfOperator: showIfOperator || null }),
      ...(showIfValue !== undefined && { showIfValue: showIfValue != null ? showIfValue : null }),
    },
  });
  res.json(question);
});

router.delete('/:id', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  await prisma.question.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export { router as questionsRouter };
