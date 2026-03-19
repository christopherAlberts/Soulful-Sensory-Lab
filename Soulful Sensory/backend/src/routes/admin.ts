import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { body, validationResult } from 'express-validator';
import { PrismaClient, Role } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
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

router.use(authenticate);
router.use(requireRole(Role.ADMIN));

router.get('/dashboard', async (_req, res) => {
  const [users, questions, codes, reports, codeRequests] = await Promise.all([
    prisma.user.count(),
    prisma.question.count(),
    prisma.accessCode.count(),
    prisma.report.count(),
    prisma.codeRequest.count({ where: { status: 'pending' } }),
  ]);

  const usedCodes = await prisma.accessCode.count({ where: { usedAt: { not: null } } });

  res.json({
    totalUsers: users,
    totalQuestions: questions,
    totalCodes: codes,
    usedCodes,
    totalReports: reports,
    pendingCodeRequests: codeRequests,
  });
});

router.post('/users',
  body('email').isEmail().normalizeEmail(),
  async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, firstName, lastName, role } = req.body;

  if (role !== Role.THERAPIST && role !== Role.ADMIN) {
    return res.status(400).json({ error: 'Can only create therapist or admin' });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(400).json({ error: 'Email already exists' });
  }

  const passwordHash = await bcrypt.hash(password || 'changeme123', 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      firstName: firstName || 'User',
      lastName: lastName || 'Name',
      role,
    },
  });

  if (role === Role.THERAPIST) {
    await prisma.therapistProfile.create({ data: { userId: user.id } });
  }

  res.status(201).json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
  });
});

router.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

router.get('/settings', async (_req, res) => {
  const settings = await prisma.systemSettings.findMany();
  const map: Record<string, string> = {};
  for (const s of settings) {
    map[s.key] = s.value;
  }
  res.json(map);
});

router.put('/default-assessments', async (req, res) => {
  const { assessments } = req.body;
  if (!assessments || !Array.isArray(assessments) || assessments.length === 0) {
    return res.status(400).json({ error: 'assessments must be a non-empty array' });
  }
  const { ASSESSMENT_IDS } = await import('../config/assessments');
  const valid = assessments.filter((id: string) => ASSESSMENT_IDS.includes(id as any));
  if (valid.length === 0) {
    return res.status(400).json({ error: 'No valid assessment IDs' });
  }
  await prisma.systemSettings.upsert({
    where: { key: 'default_assessments' },
    create: { key: 'default_assessments', value: JSON.stringify(valid) },
    update: { value: JSON.stringify(valid) },
  });
  res.json({ success: true });
});

router.put('/settings', async (req, res) => {
  const { payments_enabled, default_price_cents, therapist_discount, default_assessments, questionnaire_order } = req.body;

  // Normalize default_assessments: accept array or JSON string
  let daValue: string | null = null;
  if (default_assessments != null) {
    if (Array.isArray(default_assessments)) {
      daValue = JSON.stringify(default_assessments);
    } else if (typeof default_assessments === 'string') {
      try {
        const parsed = JSON.parse(default_assessments);
        daValue = Array.isArray(parsed) ? JSON.stringify(parsed) : null;
      } catch {
        daValue = null;
      }
    }
  }

  const updates = [
    payments_enabled != null && { key: 'payments_enabled', value: String(payments_enabled) },
    default_price_cents != null && { key: 'default_price_cents', value: String(default_price_cents) },
    therapist_discount != null && { key: 'therapist_discount', value: String(therapist_discount) },
    daValue != null && { key: 'default_assessments', value: daValue },
    questionnaire_order != null && ['specific', 'random'].includes(questionnaire_order) && { key: 'questionnaire_order', value: String(questionnaire_order) },
  ].filter(Boolean) as { key: string; value: string }[];

  for (const u of updates) {
    await prisma.systemSettings.upsert({
      where: { key: u.key },
      create: u,
      update: { value: u.value },
    });
  }

  res.json({ success: true });
});

router.get('/therapists', async (_req, res) => {
  const therapists = await prisma.therapistProfile.findMany({
    include: {
      user: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
      _count: { select: { patients: true } },
    },
  });
  res.json(therapists);
});

router.get('/therapists-with-patients', async (_req, res) => {
  const therapists = await prisma.therapistProfile.findMany({
    include: {
      user: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
      patients: {
        include: {
          user: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
          _count: { select: { reports: true } },
        },
      },
    },
    orderBy: { user: { firstName: 'asc' } },
  });

  const unassigned = await prisma.patientProfile.findMany({
    where: { therapistId: null },
    include: {
      user: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
      _count: { select: { reports: true } },
    },
  });

  res.json({ therapists, unassigned });
});

router.get('/code-requests', async (_req, res) => {
  const requests = await prisma.codeRequest.findMany({
    where: { status: 'pending' },
    include: {
      therapist: {
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(requests);
});

router.post('/code-requests/:id/fulfill', async (req, res) => {
  const request = await prisma.codeRequest.findUnique({
    where: { id: req.params.id },
    include: { therapist: true },
  });

  if (!request || request.status !== 'pending') {
    return res.status(404).json({ error: 'Request not found or already fulfilled' });
  }

  const assessmentsJson = request.assessmentsJson
    ? request.assessmentsJson
    : (await prisma.systemSettings.findUnique({ where: { key: 'default_assessments' } }))?.value
    ?? JSON.stringify(['sensory', 'sentiment']);
  const codes: string[] = [];
  for (let i = 0; i < request.quantity; i++) {
    let code = generateCode();
    while (await prisma.accessCode.findUnique({ where: { code } })) {
      code = generateCode();
    }
    codes.push(code);
    await prisma.accessCode.create({ data: { code, assessmentsJson } });
  }

  await prisma.codeRequest.update({
    where: { id: request.id },
    data: { status: 'fulfilled' },
  });

  res.json({ success: true, codes, message: `Generated ${codes.length} codes` });
});

router.post('/assign-patient', async (req, res) => {
  const { patientId, therapistId } = req.body;

  const patient = await prisma.patientProfile.findUnique({
    where: { id: patientId },
  });
  const therapist = await prisma.therapistProfile.findUnique({
    where: { id: therapistId },
  });

  if (!patient || !therapist) {
    return res.status(404).json({ error: 'Patient or therapist not found' });
  }

  await prisma.patientProfile.update({
    where: { id: patientId },
    data: { therapistId },
  });

  res.json({ success: true });
});

export { router as adminRouter };
