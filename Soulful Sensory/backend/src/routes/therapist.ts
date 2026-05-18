import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';
import { parseAssessmentsJson, ASSESSMENT_IDS } from '../config/assessments';
import { accessCodeToQuestionnaireDto } from '../utils/questionnaireAssignmentDto';

const router = Router();
const prisma = new PrismaClient();

router.use(authenticate);
router.use(requireRole(Role.THERAPIST));

router.get('/patients', async (req, res) => {
  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const patients = await prisma.patientProfile.findMany({
    where: { therapistId: tp.id },
    include: {
      user: {
        select: { id: true, email: true, firstName: true, lastName: true },
      },
      reports: {
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          createdAt: true,
          scoresJson: true,
        },
      },
    },
  });

  const userIds = patients.map((p) => p.userId);
  const patientAccessCodes =
    userIds.length === 0
      ? []
      : await prisma.accessCode.findMany({
          where: { userId: { in: userIds } },
          include: {
            questionnaireResponses: {
              orderBy: { createdAt: 'desc' },
              include: { report: { select: { id: true, createdAt: true } } },
            },
          },
          orderBy: [{ assignedAt: 'desc' }, { createdAt: 'desc' }],
        });

  const codesByUserId = new Map<string, typeof patientAccessCodes>();
  for (const ac of patientAccessCodes) {
    if (!ac.userId) continue;
    const list = codesByUserId.get(ac.userId) ?? [];
    list.push(ac);
    codesByUserId.set(ac.userId, list);
  }

  res.json(
    patients.map((p) => {
      const lastReport = p.reports[0] ?? null;
      let summary = '';
      if (lastReport?.scoresJson) {
        try {
          const scores = JSON.parse(lastReport.scoresJson);
          const cats = scores.categories || {};
          const interpretations = Object.values(cats)
            .map((c: any) => c.interpretation)
            .filter(Boolean);
          summary = interpretations.slice(0, 3).join(', ') || 'Report available';
        } catch {
          summary = 'Report available';
        }
      }
      const questionnaires = (codesByUserId.get(p.userId) ?? []).map((c) =>
        accessCodeToQuestionnaireDto(c)
      );

      return {
        id: p.id,
        user: p.user,
        dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
        phone: p.phone,
        lifeStage: p.lifeStage,
        profileCreatedAt: p.createdAt.toISOString(),
        reports: p.reports,
        lastReport,
        questionnaireTaken: p.reports.length > 0,
        reportSummary: summary,
        questionnaires,
      };
    })
  );
});

router.get('/analytics', async (req, res) => {
  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const reports = await prisma.report.findMany({
    where: { patientProfile: { therapistId: tp.id } },
    include: { patientProfile: { include: { user: true } } },
    orderBy: { createdAt: 'desc' },
  });

  const patients = await prisma.patientProfile.count({
    where: { therapistId: tp.id },
  });

  const quadrantCounts: Record<string, number> = {};
  const flagCounts: Record<string, number> = {};
  let referralSuggestedCount = 0;
  const compositeScores: number[] = [];

  for (const r of reports) {
    try {
      const scores = JSON.parse(r.scoresJson);
      const add = r.additionalScoresJson ? JSON.parse(r.additionalScoresJson) : {};
      const q = scores.sensoryQuadrants?.dominantQuadrant;
      if (q) quadrantCounts[q] = (quadrantCounts[q] || 0) + 1;
      const flags = add.clinicalFlags || {};
      if (flags.suicideRisk) flagCounts.suicideRisk = (flagCounts.suicideRisk || 0) + 1;
      if (flags.highAce) flagCounts.highAce = (flagCounts.highAce || 0) + 1;
      if (flags.combinedAnxietyDepression) flagCounts.combinedAnxietyDepression = (flagCounts.combinedAnxietyDepression || 0) + 1;
      if (add.aq10?.suggestReferral || add.raads14?.suggestReferral) referralSuggestedCount++;
      const c = add.compositeMentalHealth?.index;
      if (c != null) compositeScores.push(c);
    } catch {
      // skip parse errors
    }
  }

  const avgComposite = compositeScores.length > 0
    ? Math.round(compositeScores.reduce((a, b) => a + b, 0) / compositeScores.length)
    : null;

  res.json({
    totalPatients: patients,
    totalReports: reports.length,
    dominantQuadrants: quadrantCounts,
    clinicalFlags: flagCounts,
    referralSuggestedCount,
    averageCompositeMentalHealth: avgComposite,
    reportsLast30Days: reports.filter((r) => {
      const d = new Date(r.createdAt);
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);
      return d >= cutoff;
    }).length,
  });
});

router.get('/reports', async (req, res) => {
  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const reports = await prisma.report.findMany({
    where: {
      patientProfile: { therapistId: tp.id },
    },
    include: {
      patientProfile: {
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(
    reports.map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      patientName: `${r.patientProfile.user.firstName} ${r.patientProfile.user.lastName}`,
      patientEmail: r.patientProfile.user.email,
      scoresJson: r.scoresJson,
    }))
  );
});

router.post('/code-request', async (req, res) => {
  const { quantity: rawQuantity, assessments } = req.body as {
    quantity?: number | string;
    assessments?: string[];
  };

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const quantity = Number(rawQuantity);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be an integer greater than or equal to 1' });
  }

  const assessmentsList = Array.isArray(assessments) && assessments.length > 0
    ? assessments.filter((id: string) => ASSESSMENT_IDS.includes(id as any))
    : null;

  const request = await prisma.codeRequest.create({
    data: {
      therapistId: tp.id,
      quantity,
      assessmentsJson: assessmentsList ? JSON.stringify(assessmentsList) : null,
      status: 'pending',
    },
  });

  res.status(201).json(request);
});

router.post('/generate-code-for-patient', async (req, res) => {
  const { patientId, assessments, poolAccessCodeId } = req.body as {
    patientId?: string;
    assessments?: string[];
    poolAccessCodeId?: string;
  };

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  if (!poolAccessCodeId || typeof poolAccessCodeId !== 'string') {
    return res.status(400).json({
      error:
        'Select a code from your pool (Codes tab). Request codes from admin if you have none available.',
    });
  }

  const patient = await prisma.patientProfile.findFirst({
    where: { id: patientId, therapistId: tp.id },
    include: { user: { select: { id: true, firstName: true, lastName: true } } },
  });

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found or not assigned to you' });
  }

  const poolCode = await prisma.accessCode.findFirst({
    where: {
      id: poolAccessCodeId,
      therapistProfileId: tp.id,
      userId: null,
    },
    include: {
      _count: { select: { questionnaireResponses: true } },
    },
  });

  if (!poolCode || poolCode._count.questionnaireResponses > 0) {
    return res.status(404).json({
      error: 'That pool code is not available. Choose an unassigned code from your Codes tab.',
    });
  }

  const assessmentsList = Array.isArray(assessments) && assessments.length > 0
    ? assessments.filter((id: string) => ASSESSMENT_IDS.includes(id as any))
    : await prisma.systemSettings
        .findUnique({ where: { key: 'default_assessments' } })
        .then((s) => parseAssessmentsJson(s?.value ?? null));

  if (!assessmentsList || assessmentsList.length === 0) {
    return res.status(400).json({ error: 'At least one assessment must be selected' });
  }

  const accessCode = await prisma.accessCode.update({
    where: { id: poolCode.id },
    data: {
      assessmentsJson: JSON.stringify(assessmentsList),
      userId: patient.user.id,
      assignedAt: new Date(),
    },
  });

  res.status(201).json({
    code: accessCode.code,
    accessCodeId: accessCode.id,
    patientName: `${patient.user.firstName} ${patient.user.lastName}`,
    assessments: assessmentsList,
  });
});

router.get('/access-codes', async (req, res) => {
  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const myPatientUsers = await prisma.patientProfile.findMany({
    where: { therapistId: tp.id },
    select: { userId: true },
  });
  const patientUserIds = myPatientUsers.map((p) => p.userId);

  const codes = await prisma.accessCode.findMany({
    where: {
      OR: [
        { therapistProfileId: tp.id },
        ...(patientUserIds.length > 0 ? [{ userId: { in: patientUserIds } }] : []),
      ],
    },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          patientProfile: { select: { id: true } },
        },
      },
      questionnaireResponses: {
        select: { id: true, completedAt: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
      reports: {
        select: { id: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const rows = codes.map((c) => {
    const completedSessions = c.questionnaireResponses.filter((r) => r.completedAt != null).length;
    const inProgress = c.questionnaireResponses.some((r) => r.completedAt == null);
    const lastReportAt = c.reports[0]?.createdAt?.toISOString() ?? null;
    let status: 'unassigned' | 'assigned' | 'in_progress' | 'completed' = 'unassigned';
    if (!c.userId) {
      status = 'unassigned';
    } else if (inProgress) {
      status = 'in_progress';
    } else if (completedSessions > 0) {
      status = 'completed';
    } else {
      status = 'assigned';
    }

    const patientProfileId = c.user?.patientProfile?.id ?? null;

    return {
      id: c.id,
      code: c.code,
      createdAt: c.createdAt.toISOString(),
      assignedAt: c.assignedAt?.toISOString() ?? null,
      expiresAt: c.expiresAt?.toISOString() ?? null,
      usedAt: c.usedAt?.toISOString() ?? null,
      assessmentsJson: c.assessmentsJson,
      patient: c.user
        ? {
            patientProfileId,
            userId: c.user.id,
            firstName: c.user.firstName,
            lastName: c.user.lastName,
            email: c.user.email,
          }
        : null,
      completionsCount: completedSessions,
      inProgress,
      lastReportAt,
      status,
      canChangePatientAssignment: c.questionnaireResponses.length === 0,
    };
  });

  res.json({
    summary: {
      total: rows.length,
      poolUnassigned: rows.filter((r) => r.status === 'unassigned').length,
      linkedToPatients: rows.filter((r) => r.patient != null).length,
      inProgress: rows.filter((r) => r.inProgress).length,
      totalCompletions: rows.reduce((s, r) => s + r.completionsCount, 0),
    },
    codes: rows,
  });
});

router.post('/access-codes/:accessCodeId/assign', async (req, res) => {
  const body = req.body as { patientProfileId?: string | null; assessments?: string[] };
  const hasKey = Object.prototype.hasOwnProperty.call(body, 'patientProfileId');
  const hasAssessmentsKey = Object.prototype.hasOwnProperty.call(body, 'assessments');

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const myPatientUsers = await prisma.patientProfile.findMany({
    where: { therapistId: tp.id },
    select: { userId: true },
  });
  const patientUserIds = myPatientUsers.map((p) => p.userId);

  const code = await prisma.accessCode.findFirst({
    where: {
      id: req.params.accessCodeId,
      OR: [
        { therapistProfileId: tp.id },
        ...(patientUserIds.length > 0 ? [{ userId: { in: patientUserIds } }] : []),
      ],
    },
    include: {
      _count: { select: { questionnaireResponses: true } },
    },
  });

  if (!code) {
    return res.status(404).json({ error: 'Code not found or not accessible' });
  }

  const hasActivity = code._count.questionnaireResponses > 0;

  if (hasActivity) {
    return res.status(400).json({
      error: 'This code cannot be reassigned because the patient has already started or completed a questionnaire.',
    });
  }

  if (!hasKey) {
    return res.status(400).json({ error: 'patientProfileId is required (use null to return the code to your pool)' });
  }

  let assessmentsList: string[] | null = null;
  if (hasAssessmentsKey) {
    if (!Array.isArray(body.assessments) || body.assessments.length === 0) {
      return res.status(400).json({ error: 'At least one assessment must be selected' });
    }
    assessmentsList = body.assessments.filter((id: string) => ASSESSMENT_IDS.includes(id as any));
    if (assessmentsList.length === 0) {
      return res.status(400).json({ error: 'At least one valid assessment must be selected' });
    }
  }

  if (body.patientProfileId === null) {
    if (!code.userId) {
      return res.status(400).json({ error: 'Code is not assigned to a patient' });
    }
    await prisma.accessCode.update({
      where: { id: code.id },
      data: { userId: null, assignedAt: null },
    });
    return res.json({ success: true, action: 'unassigned' as const });
  }

  if (typeof body.patientProfileId !== 'string') {
    return res.status(400).json({ error: 'Invalid patientProfileId' });
  }

  const patient = await prisma.patientProfile.findFirst({
    where: { id: body.patientProfileId, therapistId: tp.id },
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
  });

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found or not assigned to you' });
  }

  if (!code.userId) {
    if (code.therapistProfileId !== tp.id) {
      return res.status(403).json({ error: 'Only codes in your pool can be assigned from here' });
    }
    await prisma.accessCode.update({
      where: { id: code.id },
      data: {
        userId: patient.user.id,
        assignedAt: new Date(),
        ...(assessmentsList ? { assessmentsJson: JSON.stringify(assessmentsList) } : {}),
      },
    });
    return res.json({
      success: true,
      action: 'assigned' as const,
      patient: {
        patientProfileId: patient.id,
        userId: patient.user.id,
        firstName: patient.user.firstName,
        lastName: patient.user.lastName,
        email: patient.user.email,
      },
    });
  }

  await prisma.accessCode.update({
    where: { id: code.id },
    data: {
      userId: patient.user.id,
      assignedAt: new Date(),
      ...(assessmentsList ? { assessmentsJson: JSON.stringify(assessmentsList) } : {}),
    },
  });

  return res.json({
    success: true,
    action: 'reassigned' as const,
    patient: {
      patientProfileId: patient.id,
      userId: patient.user.id,
      firstName: patient.user.firstName,
      lastName: patient.user.lastName,
      email: patient.user.email,
    },
  });
});

export { router as therapistRouter };
