import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';
import { generatePDF } from '../services/pdfReport';
import { generateReportRecommendations } from '../services/reportRecommendations';
import { buildSampleReportData } from '../services/sampleReportData';
import { ASSESSMENT_IDS } from '../config/assessments';

const router = Router();
const prisma = new PrismaClient();

// Preview JSON - must be before /:id routes
router.get('/preview', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const assessmentsParam = req.query.assessments as string | undefined;
  const assessments = assessmentsParam
    ? assessmentsParam.split(',').map((s) => s.trim()).filter((id) => ASSESSMENT_IDS.includes(id as any))
    : ['sensory', 'sentiment'];

  const { scores, sentimentScores, additionalScores } = buildSampleReportData(assessments.length > 0 ? assessments : ['sensory', 'sentiment']);
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores);

  res.json({
    patientName: 'Sample Patient (Preview)',
    createdAt: new Date().toISOString(),
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    therapistNotes: [],
    followUpResponses: [],
  });
});

// Preview PDF - must be before /:id routes
router.get('/preview/pdf', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const assessmentsParam = req.query.assessments as string | undefined;
  const assessments = assessmentsParam
    ? assessmentsParam.split(',').map((s) => s.trim()).filter((id) => ASSESSMENT_IDS.includes(id as any))
    : ['sensory', 'sentiment'];

  const { scores, sentimentScores, additionalScores } = buildSampleReportData(assessments.length > 0 ? assessments : ['sensory', 'sentiment']);
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores);

  const pdf = await generatePDF(
    'Sample Patient (Preview)',
    new Date().toLocaleDateString(),
    scores,
    undefined,
    sentimentScores,
    additionalScores,
    recommendations
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="soulful-sensory-report-preview.pdf"');
  res.send(pdf);
});

router.get('/', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: { patientProfile: true },
  });

  if (!user?.patientProfile) {
    return res.json([]);
  }

  const reports = await prisma.report.findMany({
    where: { patientProfileId: user.patientProfile.id },
    orderBy: { createdAt: 'desc' },
    include: {
      therapistNotes: true,
    },
  });

  res.json(
    reports.map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      scoresJson: r.scoresJson,
      therapistNotes: r.therapistNotes,
    }))
  );
});

router.get('/:id', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: {
      patientProfile: { include: { user: true } },
      therapistNotes: true,
    },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId && 
    (await prisma.therapistProfile.findUnique({
      where: { id: report.patientProfile.therapistId },
    }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const scores = JSON.parse(report.scoresJson);

  const questionnaireResponse = await prisma.questionnaireResponse.findFirst({
    where: { id: report.questionnaireResponseId },
    include: {
      questionResponses: { include: { question: true } },
    },
  });

  const followUpResponses = questionnaireResponse?.questionResponses
    .filter((r) => r.followUpText)
    .map((r) => ({
      questionText: r.question.questionText,
      followUpText: r.followUpText,
    })) ?? [];

  const sentimentScores = report.sentimentScoresJson
    ? JSON.parse(report.sentimentScoresJson)
    : null;

  const additionalScores = report.additionalScoresJson
    ? JSON.parse(report.additionalScoresJson)
    : null;

  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores
  );

  res.json({
    id: report.id,
    createdAt: report.createdAt,
    patientName: `${report.patientProfile.user.firstName} ${report.patientProfile.user.lastName}`,
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    therapistNotes: report.therapistNotes,
    followUpResponses,
  });
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: {
      patientProfile: { include: { user: true } },
      therapistNotes: true,
    },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId &&
    (await prisma.therapistProfile.findUnique({
      where: { id: report.patientProfile.therapistId },
    }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const scores = JSON.parse(report.scoresJson) as import('../services/scoring').ScoringResult;
  const patientName = `${report.patientProfile.user.firstName} ${report.patientProfile.user.lastName}`;
  const therapistNotes = report.therapistNotes
    .map((n) => n.content)
    .join('\n\n');
  const sentimentScores = report.sentimentScoresJson
    ? (JSON.parse(report.sentimentScoresJson) as import('../services/pdfReport').SentimentResult)
    : null;

  const additionalScores = report.additionalScoresJson
    ? (JSON.parse(report.additionalScoresJson) as import('../services/pdfReport').AdditionalScores)
    : null;

  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores
  );

  const pdf = await generatePDF(
    patientName,
    new Date(report.createdAt).toLocaleDateString(),
    scores,
    therapistNotes || undefined,
    sentimentScores,
    additionalScores,
    recommendations
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="soulful-sensory-report-${report.id}.pdf"`);
  res.send(pdf);
});

router.post('/:id/notes', authenticate, requireRole(Role.THERAPIST), async (req, res) => {
  const { content } = req.body;

  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: { patientProfile: true },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp || report.patientProfile.therapistId !== tp.id) {
    return res.status(403).json({ error: 'Not your patient' });
  }

  const note = await prisma.therapistNote.create({
    data: {
      reportId: report.id,
      therapistId: tp.id,
      content: content || '',
    },
  });

  res.status(201).json(note);
});

export { router as reportsRouter };
