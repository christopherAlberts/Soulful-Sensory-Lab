import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';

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
      return {
        id: p.id,
        user: p.user,
        reports: p.reports,
        lastReport,
        questionnaireTaken: p.reports.length > 0,
        reportSummary: summary,
      };
    })
  );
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
  const { quantity = 10 } = req.body;

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp) {
    return res.status(404).json({ error: 'Therapist profile not found' });
  }

  const request = await prisma.codeRequest.create({
    data: {
      therapistId: tp.id,
      quantity: Math.min(quantity, 100),
      status: 'pending',
    },
  });

  res.status(201).json(request);
});

export { router as therapistRouter };
