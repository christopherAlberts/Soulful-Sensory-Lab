import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { body, validationResult } from 'express-validator';
import { PrismaClient, Role, PatientLifeStage } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { parseDateOnly, isReasonableDob, isPatientLifeStage } from '../utils/patientProfile';
import { normalizePaymentCurrency } from '../config/paymentCurrency';
import { ASSESSMENT_IDS } from '../config/assessments';
import { isClinicalStyle } from '../config/clinicalStyle';
const router = Router();
const prisma = new PrismaClient();

const REPORT_VISIBLE_GRAPH_IDS = [
  'quadrantHeatmap',
  'radarProfile',
  'seekingAvoidanceBars',
  'stackedCategoryDistribution',
  'mentalHealthComparison',
  'interpretationDistribution',
  'sensoryMentalHealthScatter',
  'severityMatrixBubble',
  'triggerPareto',
  'profileCards',
  'iconSummaryStrip',
  'bodyMap',
  'timeSensoryHeatmap',
  'prePostIntervention',
  'sensoryTrendLines',
] as const;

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

  /** Instrument types registered for the questionnaire (sensory, mood, PHQ-9, GAD-7, …). */
  const totalAssessments = ASSESSMENT_IDS.length;

  res.json({
    totalUsers: users,
    totalQuestions: questions,
    totalCodes: codes,
    usedCodes,
    totalReports: reports,
    pendingCodeRequests: codeRequests,
    totalAssessments,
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

router.get('/admins', async (_req, res) => {
  const admins = await prisma.user.findMany({
    where: { role: Role.ADMIN },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(admins);
});

router.patch(
  '/admins/:id',
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().trim().notEmpty(),
  body('lastName').optional().trim().notEmpty(),
  body('password').optional().isLength({ min: 8 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const id = req.params?.id;
    if (!id) {
      return res.status(400).json({ error: 'Missing admin id' });
    }
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing || existing.role !== Role.ADMIN) {
      return res.status(404).json({ error: 'Admin account not found' });
    }

    const { email, firstName, lastName, password } = req.body as {
      email?: string;
      firstName?: string;
      lastName?: string;
      password?: string;
    };

    if (
      email === undefined &&
      firstName === undefined &&
      lastName === undefined &&
      (password === undefined || password === '')
    ) {
      return res.status(400).json({ error: 'No changes provided' });
    }

    if (email && email !== existing.email) {
      const taken = await prisma.user.findUnique({ where: { email } });
      if (taken) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }

    const data: {
      email?: string;
      firstName?: string;
      lastName?: string;
      passwordHash?: string;
    } = {};
    if (email !== undefined) data.email = email;
    if (firstName !== undefined) data.firstName = firstName;
    if (lastName !== undefined) data.lastName = lastName;
    if (password && String(password).length > 0) {
      data.passwordHash = await bcrypt.hash(String(password), 12);
    }

    const user = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
      },
    });
    res.json(user);
  }
);

router.delete('/admins/:id', async (req, res) => {
  const id = req.params?.id;
  if (!id) {
    return res.status(400).json({ error: 'Missing admin id' });
  }
  const requesterId = req.user!.userId;

  if (id === requesterId) {
    return res.status(400).json({ error: 'You cannot remove your own admin account' });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role !== Role.ADMIN) {
    return res.status(404).json({ error: 'Admin account not found' });
  }

  const adminCount = await prisma.user.count({ where: { role: Role.ADMIN } });
  if (adminCount <= 1) {
    return res.status(400).json({ error: 'Cannot remove the last admin account' });
  }

  const todoLinks = await prisma.adminTodo.count({
    where: { OR: [{ assigneeId: id }, { assignerId: id }] },
  });
  if (todoLinks > 0) {
    return res.status(400).json({
      error:
        'This admin is linked to team todos (assigner or assignee). Reassign or resolve those todos before removing the account.',
    });
  }

  await prisma.user.delete({ where: { id } });
  res.json({ success: true });
});

router.get('/patients', async (_req, res) => {
  const patients = await prisma.user.findMany({
    where: { role: Role.PATIENT },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      createdAt: true,
      patientProfile: {
        select: {
          id: true,
          createdAt: true,
          dateOfBirth: true,
          phone: true,
          lifeStage: true,
          therapist: {
            select: {
              user: {
                select: { firstName: true, lastName: true, email: true },
              },
            },
          },
          _count: { select: { reports: true } },
        },
      },
      _count: {
        select: {
          questionnaireResponses: true,
          accessCodes: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(patients);
});

router.patch(
  '/patients/:id',
  body('email').optional().isEmail().normalizeEmail(),
  body('firstName').optional().trim().notEmpty(),
  body('lastName').optional().trim().notEmpty(),
  body('password').optional().isLength({ min: 8 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const id = req.params?.id;
    if (!id) {
      return res.status(400).json({ error: 'Missing patient id' });
    }

    const existing = await prisma.user.findUnique({
      where: { id },
      include: { patientProfile: true },
    });
    if (!existing || existing.role !== Role.PATIENT) {
      return res.status(404).json({ error: 'Patient account not found' });
    }

    const { email, firstName, lastName, password, dateOfBirth, phone, lifeStage } = req.body as {
      email?: string;
      firstName?: string;
      lastName?: string;
      password?: string;
      dateOfBirth?: string | null;
      phone?: string | null;
      lifeStage?: string | null;
    };

    const hasUserUpdate =
      email !== undefined ||
      firstName !== undefined ||
      lastName !== undefined ||
      (password !== undefined && String(password).length > 0);

    const hasProfileUpdate =
      dateOfBirth !== undefined ||
      phone !== undefined ||
      lifeStage !== undefined;

    if (!hasUserUpdate && !hasProfileUpdate) {
      return res.status(400).json({ error: 'No changes provided' });
    }

    if (email && email !== existing.email) {
      const taken = await prisma.user.findUnique({ where: { email } });
      if (taken) {
        return res.status(400).json({ error: 'Email already in use' });
      }
    }

    const data: {
      email?: string;
      firstName?: string;
      lastName?: string;
      passwordHash?: string;
    } = {};
    if (email !== undefined) data.email = email;
    if (firstName !== undefined) data.firstName = firstName;
    if (lastName !== undefined) data.lastName = lastName;
    if (password !== undefined && String(password).length > 0) {
      data.passwordHash = await bcrypt.hash(String(password), 12);
    }

    const profileData: {
      dateOfBirth?: Date | null;
      phone?: string | null;
      lifeStage?: PatientLifeStage | null;
    } = {};

    if (hasProfileUpdate && existing.patientProfile) {
      if (dateOfBirth !== undefined) {
        if (dateOfBirth === null || dateOfBirth === '') {
          profileData.dateOfBirth = null;
        } else {
          const raw = String(dateOfBirth).slice(0, 10);
          const dob = parseDateOnly(raw);
          if (!dob || !isReasonableDob(dob)) {
            return res.status(400).json({ error: 'Invalid date of birth' });
          }
          profileData.dateOfBirth = dob;
        }
      }
      if (phone !== undefined) {
        const p = phone == null ? '' : String(phone).trim();
        profileData.phone = p.length > 0 ? p : null;
        if (profileData.phone && (profileData.phone.length < 5 || profileData.phone.length > 40)) {
          return res.status(400).json({ error: 'Phone must be 5–40 characters when set' });
        }
      }
      if (lifeStage !== undefined) {
        if (lifeStage === null || lifeStage === '') {
          profileData.lifeStage = null;
        } else if (!isPatientLifeStage(String(lifeStage))) {
          return res.status(400).json({ error: 'Invalid life stage' });
        } else {
          profileData.lifeStage = lifeStage as PatientLifeStage;
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(data).length > 0) {
        await tx.user.update({ where: { id }, data });
      }
      if (Object.keys(profileData).length > 0 && existing.patientProfile) {
        await tx.patientProfile.update({
          where: { userId: id },
          data: profileData,
        });
      }
    });

    const patient = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
        patientProfile: {
          select: {
            id: true,
            createdAt: true,
            dateOfBirth: true,
            phone: true,
            lifeStage: true,
            therapist: {
              select: {
                user: {
                  select: { firstName: true, lastName: true, email: true },
                },
              },
            },
            _count: { select: { reports: true } },
          },
        },
        _count: {
          select: {
            questionnaireResponses: true,
            accessCodes: true,
          },
        },
      },
    });
    res.json(patient);
  }
);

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
  const {
    payments_enabled,
    default_price_cents,
    therapist_discount,
    default_assessments,
    questionnaire_order,
    payment_currency,
    clinical_style,
    report_visible_graphs,
  } = req.body;

  if (payment_currency != null) {
    const normalized = normalizePaymentCurrency(String(payment_currency));
    if (!normalized) {
      return res.status(400).json({ error: 'Invalid payment_currency' });
    }
  }

  if (clinical_style != null && !isClinicalStyle(String(clinical_style))) {
    return res.status(400).json({ error: 'Invalid clinical_style' });
  }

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

  // Normalize report_visible_graphs: accept array or JSON string
  let reportVisibleGraphsValue: string | null = null;
  if (report_visible_graphs != null) {
    let parsed: unknown = report_visible_graphs;
    if (typeof report_visible_graphs === 'string') {
      try {
        parsed = JSON.parse(report_visible_graphs);
      } catch {
        return res.status(400).json({ error: 'Invalid report_visible_graphs' });
      }
    }
    if (!Array.isArray(parsed)) {
      return res.status(400).json({ error: 'report_visible_graphs must be an array' });
    }
    const valid = parsed.filter(
      (id): id is (typeof REPORT_VISIBLE_GRAPH_IDS)[number] =>
        typeof id === 'string' && REPORT_VISIBLE_GRAPH_IDS.includes(id as (typeof REPORT_VISIBLE_GRAPH_IDS)[number])
    );
    if (valid.length === 0) {
      return res.status(400).json({ error: 'report_visible_graphs must include at least one valid graph id' });
    }
    reportVisibleGraphsValue = JSON.stringify(valid);
  }

  const updates = [
    payments_enabled != null && { key: 'payments_enabled', value: String(payments_enabled) },
    default_price_cents != null && { key: 'default_price_cents', value: String(default_price_cents) },
    payment_currency != null && {
      key: 'payment_currency',
      value: normalizePaymentCurrency(String(payment_currency))!,
    },
    therapist_discount != null && { key: 'therapist_discount', value: String(therapist_discount) },
    daValue != null && { key: 'default_assessments', value: daValue },
    questionnaire_order != null && ['specific', 'random'].includes(questionnaire_order) && { key: 'questionnaire_order', value: String(questionnaire_order) },
    clinical_style != null && { key: 'clinical_style', value: String(clinical_style) },
    reportVisibleGraphsValue != null && { key: 'report_visible_graphs', value: reportVisibleGraphsValue },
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
    await prisma.accessCode.create({
      data: {
        code,
        assessmentsJson,
        therapistProfileId: request.therapistId,
      },
    });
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
