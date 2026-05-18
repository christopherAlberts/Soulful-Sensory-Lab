import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import crypto from 'crypto';
import { PrismaClient, Role } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { parseAssessmentsJson, buildSectionOrder } from '../config/assessments';
import { accessCodeToQuestionnaireDto } from '../utils/questionnaireAssignmentDto';

const router = Router();
const prisma = new PrismaClient();

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

router.post('/redeem',
  authenticate,
  body('code').trim().notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { code } = req.body;
    const normalized = code.replace(/\s/g, '').toUpperCase();

    const accessCode = await prisma.accessCode.findUnique({
      where: { code: normalized },
    });

    if (!accessCode) {
      return res.status(404).json({ error: 'Invalid code' });
    }

    if (accessCode.expiresAt && accessCode.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Code expired' });
    }

    if (accessCode.userId && accessCode.userId !== req.user!.userId) {
      return res.status(403).json({ error: 'Code assigned to another user' });
    }

    const assignData: { userId: string; assignedAt?: Date } = { userId: req.user!.userId };
    if (!accessCode.userId) {
      assignData.assignedAt = new Date();
    }

    await prisma.accessCode.update({
      where: { id: accessCode.id },
      data: assignData,
    });

    const inProgress = await prisma.questionnaireResponse.findFirst({
      where: {
        accessCodeId: accessCode.id,
        userId: req.user!.userId,
        completedAt: null,
      },
    });

    if (inProgress) {
      return res.json({
        success: true,
        questionnaireResponseId: inProgress.id,
        completed: false,
      });
    }

    const assessments = accessCode.assessmentsJson
      ? parseAssessmentsJson(accessCode.assessmentsJson)
      : await prisma.systemSettings
          .findUnique({ where: { key: 'default_assessments' } })
          .then((s) => parseAssessmentsJson(s?.value ?? null));

    const orderMode = await prisma.systemSettings
      .findUnique({ where: { key: 'questionnaire_order' } })
      .then((s) => (s?.value === 'random' ? 'random' : 'specific'));

    const sectionOrder = buildSectionOrder(assessments, orderMode);

    const response = await prisma.questionnaireResponse.create({
      data: {
        userId: req.user!.userId,
        accessCodeId: accessCode.id,
        assessmentsJson: JSON.stringify(assessments),
        sectionOrderJson: JSON.stringify(sectionOrder),
      },
    });

    res.json({
      success: true,
      questionnaireResponseId: response.id,
      completed: false,
    });
  }
);

router.get('/my', authenticate, async (req, res) => {
  const codes = await prisma.accessCode.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(codes);
});

router.get('/my-questionnaires', authenticate, async (req, res) => {
  if (req.user!.role !== Role.PATIENT) {
    return res.status(403).json({ error: 'Only patients can view this list' });
  }

  const codes = await prisma.accessCode.findMany({
    where: { userId: req.user!.userId },
    include: {
      questionnaireResponses: {
        orderBy: { createdAt: 'desc' },
        include: { report: { select: { id: true, createdAt: true } } },
      },
    },
    orderBy: [{ assignedAt: 'desc' }, { createdAt: 'desc' }],
  });

  res.json({
    questionnaires: codes.map((c) => accessCodeToQuestionnaireDto(c)),
  });
});

router.post('/my-questionnaires/:accessCodeId/start', authenticate, async (req, res) => {
  if (req.user!.role !== Role.PATIENT) {
    return res.status(403).json({ error: 'Only patients can start questionnaires' });
  }

  const accessCode = await prisma.accessCode.findFirst({
    where: {
      id: req.params.accessCodeId,
      userId: req.user!.userId,
    },
  });

  if (!accessCode) {
    return res.status(404).json({ error: 'Assigned questionnaire not found' });
  }

  if (accessCode.expiresAt && accessCode.expiresAt < new Date()) {
    return res.status(400).json({ error: 'Questionnaire access has expired' });
  }

  const inProgress = await prisma.questionnaireResponse.findFirst({
    where: {
      accessCodeId: accessCode.id,
      userId: req.user!.userId,
      completedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (inProgress) {
    return res.json({
      success: true,
      questionnaireResponseId: inProgress.id,
      completed: false,
    });
  }

  const assessments = accessCode.assessmentsJson
    ? parseAssessmentsJson(accessCode.assessmentsJson)
    : await prisma.systemSettings
        .findUnique({ where: { key: 'default_assessments' } })
        .then((s) => parseAssessmentsJson(s?.value ?? null));

  const orderMode = await prisma.systemSettings
    .findUnique({ where: { key: 'questionnaire_order' } })
    .then((s) => (s?.value === 'random' ? 'random' : 'specific'));

  const sectionOrder = buildSectionOrder(assessments, orderMode);

  const response = await prisma.questionnaireResponse.create({
    data: {
      userId: req.user!.userId,
      accessCodeId: accessCode.id,
      assessmentsJson: JSON.stringify(assessments),
      sectionOrderJson: JSON.stringify(sectionOrder),
    },
  });

  return res.json({
    success: true,
    questionnaireResponseId: response.id,
    completed: false,
  });
});

router.post('/generate', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const { count = 1, expiresAt, assessments } = req.body;
  const assessmentsList = Array.isArray(assessments) && assessments.length > 0
    ? assessments
    : await prisma.systemSettings
        .findUnique({ where: { key: 'default_assessments' } })
        .then((s) => parseAssessmentsJson(s?.value ?? null));
  const assessmentsJson = JSON.stringify(assessmentsList);

  const codes: string[] = [];
  const created = [];

  for (let i = 0; i < Math.min(count, 100); i++) {
    let code = generateCode();
    while (await prisma.accessCode.findUnique({ where: { code } })) {
      code = generateCode();
    }
    codes.push(code);
    const ac = await prisma.accessCode.create({
      data: {
        code,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        assessmentsJson,
      },
    });
    created.push(ac);
  }

  res.status(201).json({ codes: created });
});

router.get('/admin', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const codes = await prisma.accessCode.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: {
      user: { select: { email: true, firstName: true, lastName: true } },
    },
  });
  res.json(codes);
});

export { router as codesRouter };
